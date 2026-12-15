// SPDX-License-Identifier: GPL-2.0-or-later
//
// Pure data helpers: turn `pactl -f json` output into the model the menu
// renders. Nothing here touches GNOME Shell, so it runs under plain gjs tests.

/** Streams that should never be listed (system sounds, meters, ...). */
const HIDDEN_ROLES = new Set(['event', 'test', 'abstract', 'filter']);
const HIDDEN_APP_IDS = new Set([
    'org.gnome.Shell',
    'org.PulseAudio.pavucontrol',
    'com.saivert.pwvucontrol',
]);

/**
 * @typedef {object} Sink
 * @property {number} index
 * @property {string} name
 * @property {string} description
 */

/**
 * @typedef {object} AppEntry
 * @property {string} key          stable key used to group streams
 * @property {string} name         label shown to the user
 * @property {string|null} iconName themed icon name, if known
 * @property {number[]} streams    sink-input indexes belonging to the app
 * @property {number|null} sinkIndex sink the app is on (null = mixed/none)
 * @property {boolean} playing     true if at least one stream is not paused
 */

/**
 * @param {string} text JSON printed by `pactl -f json list sinks`
 * @returns {Sink[]}
 */
export function parseSinks(text) {
    const list = safeParse(text);
    return list
        .filter(s => Number.isInteger(s?.index) && typeof s?.name === 'string')
        .map(s => ({
            index: s.index,
            name: s.name,
            description: s.description || s.properties?.['device.description'] || s.name,
        }))
        .sort((a, b) => a.description.localeCompare(b.description));
}

/**
 * @param {string} text JSON printed by `pactl -f json info`
 * @returns {string|null} name of the default sink
 */
export function parseDefaultSink(text) {
    const info = safeParse(text, null);
    return typeof info?.default_sink_name === 'string' ? info.default_sink_name : null;
}

/**
 * Group sink inputs by application.
 *
 * @param {string} text JSON printed by `pactl -f json list sink-inputs`
 * @returns {AppEntry[]}
 */
export function parseApps(text) {
    const byKey = new Map();

    for (const input of safeParse(text)) {
        if (!Number.isInteger(input?.index))
            continue;
        const props = input.properties ?? {};
        if (isHidden(props))
            continue;

        const name = props['application.name'] || props['application.process.binary'] ||
            props['media.name'] || 'Unknown';
        const key = name.toLowerCase();
        const sink = Number.isInteger(input.sink) && input.sink >= 0 && input.sink < 0xffffffff
            ? input.sink : null;

        let entry = byKey.get(key);
        if (!entry) {
            entry = {
                key,
                name,
                iconName: props['application.icon_name'] || props['application.icon-name'] || null,
                binary: props['application.process.binary'] || null,
                streams: [],
                sinks: new Set(),
                playing: false,
            };
            byKey.set(key, entry);
        }
        entry.streams.push(input.index);
        if (sink !== null)
            entry.sinks.add(sink);
        if (!input.corked)
            entry.playing = true;
    }

    return [...byKey.values()]
        .map(({sinks, ...rest}) => ({
            ...rest,
            sinkIndex: sinks.size === 1 ? [...sinks][0] : null,
        }))
        .sort((a, b) => Number(b.playing) - Number(a.playing) || a.name.localeCompare(b.name));
}

/**
 * @param {object} props sink-input properties
 * @returns {boolean}
 */
export function isHidden(props) {
    if (HIDDEN_ROLES.has(String(props['media.role'] ?? '').toLowerCase()))
        return true;
    if (HIDDEN_APP_IDS.has(props['application.id']))
        return true;
    // Peak meters and loopbacks created by mixers/effects
    if (props['stream.monitor'] === 'true' || props['node.passive'] === 'true')
        return true;
    return false;
}

/**
 * @param {AppEntry[]} apps
 * @param {Sink[]} sinks
 * @param {string|null} defaultSinkName
 * @returns {number} how many apps play on something other than the default
 */
export function countRerouted(apps, sinks, defaultSinkName) {
    const def = sinks.find(s => s.name === defaultSinkName);
    if (!def)
        return 0;
    return apps.filter(a => a.sinkIndex !== null && a.sinkIndex !== def.index).length;
}

function safeParse(text, fallback = []) {
    try {
        const value = JSON.parse(text);
        if (Array.isArray(fallback))
            return Array.isArray(value) ? value : fallback;
        return value ?? fallback;
    } catch {
        return fallback;
    }
}
