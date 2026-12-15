// SPDX-License-Identifier: GPL-2.0-or-later
//
// Thin async wrapper around the `pactl` command line tool. pactl talks to
// pipewire-pulse (or PulseAudio), so this works on both sound servers.

import Gio from 'gi://Gio';
import GLib from 'gi://GLib';

import {parseApps, parseDefaultSink, parseSinks} from './model.js';

/**
 * @returns {boolean} true if pactl is installed
 */
export function isAvailable() {
    return GLib.find_program_in_path('pactl') !== null;
}

/**
 * Run pactl and resolve with its stdout.
 *
 * @param {string[]} args
 * @param {Gio.Cancellable|null} cancellable
 * @returns {Promise<string>}
 */
export function run(args, cancellable = null) {
    return new Promise((resolve, reject) => {
        let proc;
        try {
            proc = Gio.Subprocess.new(['pactl', ...args],
                Gio.SubprocessFlags.STDOUT_PIPE | Gio.SubprocessFlags.STDERR_PIPE);
        } catch (e) {
            reject(e);
            return;
        }
        proc.communicate_utf8_async(null, cancellable, (p, res) => {
            try {
                const [, stdout, stderr] = p.communicate_utf8_finish(res);
                if (p.get_successful())
                    resolve(stdout ?? '');
                else
                    reject(new Error(`pactl ${args.join(' ')}: ${(stderr ?? '').trim()}`));
            } catch (e) {
                reject(e);
            }
        });
    });
}

/**
 * Snapshot of everything the menu needs.
 *
 * @param {Gio.Cancellable|null} cancellable
 */
export async function snapshot(cancellable = null) {
    const [sinks, inputs, info] = await Promise.all([
        run(['-f', 'json', 'list', 'sinks'], cancellable),
        run(['-f', 'json', 'list', 'sink-inputs'], cancellable),
        run(['-f', 'json', 'info'], cancellable),
    ]);
    return {
        sinks: parseSinks(sinks),
        apps: parseApps(inputs),
        defaultSink: parseDefaultSink(info),
    };
}

/**
 * Move every stream of an app to a sink. The sound server remembers the
 * choice per application, so the app keeps using that device next time.
 *
 * @param {number[]} streams sink-input indexes
 * @param {string} sinkName
 */
export async function moveStreams(streams, sinkName) {
    await Promise.all(streams.map(index =>
        run(['move-sink-input', String(index), sinkName])));
}
