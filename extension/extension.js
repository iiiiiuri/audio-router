// SPDX-License-Identifier: GPL-2.0-or-later
//
// Audio Router — pick the output device of each app from Quick Settings.

import Clutter from 'gi://Clutter';
import Gio from 'gi://Gio';
import GLib from 'gi://GLib';
import GObject from 'gi://GObject';
import Shell from 'gi://Shell';
import St from 'gi://St';

import * as Main from 'resource:///org/gnome/shell/ui/main.js';
import * as PopupMenu from 'resource:///org/gnome/shell/ui/popupMenu.js';
import {QuickMenuToggle, SystemIndicator} from 'resource:///org/gnome/shell/ui/quickSettings.js';
import * as Volume from 'resource:///org/gnome/shell/ui/status/volume.js';
import {Extension, gettext as _, ngettext} from 'resource:///org/gnome/shell/extensions/extension.js';

import * as Pactl from './lib/pactl.js';
import {countRerouted} from './lib/model.js';

const REFRESH_DELAY_MS = 200;
const FALLBACK_APP_ICON = 'audio-x-generic-symbolic';
const MIXER_SIGNALS = [
    'stream-added',
    'stream-removed',
    'output-added',
    'output-removed',
    'default-sink-changed',
];

const AppRow = GObject.registerClass(
class AppRow extends PopupMenu.PopupSubMenuMenuItem {
    _init(app, sinks, onPick) {
        super._init(app.name, true);
        this.add_style_class_name('audio-router-app');

        this.icon.gicon = appIcon(app);

        const current = sinks.find(s => s.index === app.sinkIndex);
        this._status = new St.Label({
            text: current ? current.description : _('Several devices'),
            style_class: 'audio-router-status',
            y_align: Clutter.ActorAlign.CENTER,
            opacity: 165,
        });
        this.insert_child_below(this._status, this._triangleBin);

        // Paused apps (e.g. a stopped player) are listed but dimmed
        if (!app.playing) {
            this.icon.opacity = 140;
            this.label.opacity = 140;
        }

        for (const sink of sinks) {
            const item = new PopupMenu.PopupMenuItem(sink.description);
            item.setOrnament(sink.index === app.sinkIndex
                ? PopupMenu.Ornament.CHECK : PopupMenu.Ornament.NONE);
            item.connect('activate', () => onPick(app, sink));
            this.menu.addMenuItem(item);
        }
    }
});

const RouterToggle = GObject.registerClass(
class RouterToggle extends QuickMenuToggle {
    _init(extension) {
        super._init({
            title: _('App Audio'),
            gicon: extension.icon,
            toggleMode: false,
        });
        this.add_style_class_name('audio-router-toggle');

        this._cancellable = new Gio.Cancellable();
        this._refreshId = 0;
        this._available = Pactl.isAvailable();

        this.menu.setHeader(extension.icon, _('App Audio'), _('Choose where each app plays'));
        this._section = new PopupMenu.PopupMenuSection();
        this.menu.addMenuItem(this._section);
        this.menu.addMenuItem(new PopupMenu.PopupSeparatorMenuItem());
        this.menu.addSettingsAction(_('Sound Settings'), 'gnome-sound-panel.desktop');

        this.connect('clicked', () => this.menu.open());
        this._menuOpenId = this.menu.connect('open-state-changed', (_m, open) => {
            if (open)
                this._refresh();
        });

        this._mixer = Volume.getMixerControl();
        this._mixerIds = MIXER_SIGNALS.map(sig =>
            this._mixer.connect(sig, () => this._queueRefresh()));

        this._refresh();
    }

    _queueRefresh() {
        if (this._refreshId || this._cancellable.is_cancelled())
            return;
        this._refreshId = GLib.timeout_add(GLib.PRIORITY_DEFAULT, REFRESH_DELAY_MS, () => {
            this._refreshId = 0;
            this._refresh();
            return GLib.SOURCE_REMOVE;
        });
    }

    async _refresh() {
        if (!this._available) {
            this.subtitle = _('pactl not found');
            this._showMessage(_('Install “pactl” (package pulseaudio-utils) to use Audio Router.'));
            return;
        }

        let state;
        try {
            state = await Pactl.snapshot(this._cancellable);
        } catch (e) {
            if (!e.matches?.(Gio.IOErrorEnum, Gio.IOErrorEnum.CANCELLED))
                console.error(`Audio Router: ${e.message}`);
            return;
        }
        if (this._cancellable.is_cancelled())
            return;

        const {apps, sinks, defaultSink} = state;
        const rerouted = countRerouted(apps, sinks, defaultSink);
        this.checked = rerouted > 0;
        if (apps.length === 0)
            this.subtitle = _('No apps playing');
        else if (rerouted > 0)
            this.subtitle = ngettext('%d app rerouted', '%d apps rerouted', rerouted).format(rerouted);
        else
            this.subtitle = ngettext('%d app', '%d apps', apps.length).format(apps.length);

        // Only rebuild the list while it is visible: it is cheap, but keeps an
        // open submenu from collapsing because of unrelated stream changes.
        if (this.menu.isOpen || this._section.isEmpty())
            this._rebuild(apps, sinks);
    }

    _rebuild(apps, sinks) {
        this._section.removeAll();
        if (apps.length === 0) {
            this._showMessage(_('No apps are playing sound'));
            return;
        }
        for (const app of apps)
            this._section.addMenuItem(new AppRow(app, sinks, (a, s) => this._move(a, s)));
    }

    _showMessage(text) {
        this._section.removeAll();
        const item = new PopupMenu.PopupMenuItem(text, {reactive: false, can_focus: false});
        item.add_style_class_name('audio-router-empty');
        this._section.addMenuItem(item);
    }

    async _move(app, sink) {
        try {
            await Pactl.moveStreams(app.streams, sink.name);
        } catch (e) {
            console.error(`Audio Router: ${e.message}`);
            Main.notifyError(_('Audio Router'),
                _('Could not move %s to %s').format(app.name, sink.description));
        }
        this._queueRefresh();
    }

    destroy() {
        this._cancellable.cancel();
        if (this._refreshId) {
            GLib.source_remove(this._refreshId);
            this._refreshId = 0;
        }
        this._mixerIds.forEach(id => this._mixer.disconnect(id));
        this._mixerIds = [];
        this._mixer = null;
        if (this._menuOpenId) {
            this.menu.disconnect(this._menuOpenId);
            this._menuOpenId = 0;
        }
        this._section.destroy();
        this._section = null;
        super.destroy();
    }
});

const RouterIndicator = GObject.registerClass(
class RouterIndicator extends SystemIndicator {
    _init(extension) {
        super._init();
        this.quickSettingsItems.push(new RouterToggle(extension));
    }

    destroy() {
        this.quickSettingsItems.forEach(item => item.destroy());
        super.destroy();
    }
});

/**
 * Best icon for an app: the one the stream advertises, else the matching
 * desktop app, else a generic speaker.
 *
 * @param {object} app
 * @returns {Gio.Icon}
 */
function appIcon(app) {
    if (app.iconName)
        return new Gio.ThemedIcon({name: app.iconName});

    const appSystem = Shell.AppSystem.get_default();
    for (const hint of [app.name, app.binary]) {
        if (!hint)
            continue;
        const found = appSystem.lookup_desktop_wmclass(hint) ??
            appSystem.lookup_startup_wmclass(hint) ??
            appSystem.lookup_app(`${hint.toLowerCase()}.desktop`);
        const icon = found?.get_icon();
        if (icon)
            return icon;
    }
    return new Gio.ThemedIcon({name: FALLBACK_APP_ICON});
}

export default class AudioRouterExtension extends Extension {
    enable() {
        this.icon = Gio.icon_new_for_string(`${this.path}/icons/audio-router-symbolic.svg`);
        this._indicator = new RouterIndicator(this);
        Main.panel.statusArea.quickSettings.addExternalIndicator(this._indicator);
    }

    disable() {
        this._indicator?.destroy();
        this._indicator = null;
        this.icon = null;
    }
}
