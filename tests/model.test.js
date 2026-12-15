// SPDX-License-Identifier: GPL-2.0-or-later
// Run with: gjs -m tests/model.test.js

import System from 'system';
import {countRerouted, isHidden, parseApps, parseDefaultSink, parseSinks} from '../extension/lib/model.js';

let failures = 0;
let passed = 0;

function test(name, fn) {
    try {
        fn();
        passed++;
        print(`ok   ${name}`);
    } catch (e) {
        failures++;
        print(`FAIL ${name}\n     ${e.message}`);
    }
}

function eq(actual, expected, msg = '') {
    const a = JSON.stringify(actual);
    const b = JSON.stringify(expected);
    if (a !== b)
        throw new Error(`${msg}\n     expected ${b}\n     got      ${a}`);
}

const SINKS = JSON.stringify([
    {index: 57, name: 'alsa_output.usb-headset.analog-stereo', description: 'Headset - Analog', properties: {}},
    {index: 59, name: 'alsa_output.usb-soundbar.analog-stereo', description: 'Soundbar', properties: {}},
    {index: 80, name: 'easyeffects_sink', description: 'Easy Effects Sink', properties: {}},
]);

const INPUTS = JSON.stringify([
    {index: 1, sink: 57, corked: false, properties: {'application.name': 'Spotify', 'application.icon_name': 'spotify-client'}},
    {index: 2, sink: 59, corked: false, properties: {'application.name': 'Firefox', 'application.process.binary': 'firefox'}},
    {index: 3, sink: 59, corked: true, properties: {'application.name': 'Firefox', 'application.process.binary': 'firefox'}},
    {index: 4, sink: 57, corked: false, properties: {'application.name': 'GNOME Shell', 'application.id': 'org.gnome.Shell', 'media.role': 'event'}},
    {index: 5, sink: 4294967295, corked: true, properties: {'application.name': 'Paused Player'}},
    {index: 6, sink: 57, corked: false, properties: {'media.name': 'peak', 'stream.monitor': 'true'}},
]);

test('parseSinks sorts by description and keeps name/index', () => {
    eq(parseSinks(SINKS).map(s => s.description), ['Easy Effects Sink', 'Headset - Analog', 'Soundbar']);
    eq(parseSinks(SINKS)[1], {index: 57, name: 'alsa_output.usb-headset.analog-stereo', description: 'Headset - Analog'});
});

test('parseSinks tolerates garbage', () => {
    eq(parseSinks('not json'), []);
    eq(parseSinks('{"a":1}'), []);
    eq(parseSinks('[{"index":"x"}]'), []);
});

test('parseDefaultSink reads default_sink_name', () => {
    eq(parseDefaultSink('{"default_sink_name":"easyeffects_sink"}'), 'easyeffects_sink');
    eq(parseDefaultSink('{}'), null);
    eq(parseDefaultSink('nope'), null);
});

test('parseApps groups streams of the same app', () => {
    const firefox = parseApps(INPUTS).find(a => a.name === 'Firefox');
    eq(firefox.streams, [2, 3]);
    eq(firefox.sinkIndex, 59);
    eq(firefox.playing, true);
});

test('parseApps hides system sounds and meters', () => {
    const names = parseApps(INPUTS).map(a => a.name);
    eq(names.includes('GNOME Shell'), false);
    eq(names.includes('peak'), false);
});

test('parseApps lists playing apps first, then paused', () => {
    eq(parseApps(INPUTS).map(a => a.name), ['Firefox', 'Spotify', 'Paused Player']);
});

test('parseApps treats unlinked streams as no sink', () => {
    const paused = parseApps(INPUTS).find(a => a.name === 'Paused Player');
    eq(paused.sinkIndex, null);
    eq(paused.playing, false);
});

test('parseApps reports mixed sinks as null', () => {
    const mixed = JSON.stringify([
        {index: 1, sink: 57, corked: false, properties: {'application.name': 'Chrome'}},
        {index: 2, sink: 59, corked: false, properties: {'application.name': 'chrome'}},
    ]);
    const [app] = parseApps(mixed);
    eq(app.streams, [1, 2]);
    eq(app.sinkIndex, null);
});

test('parseApps keeps the advertised icon', () => {
    eq(parseApps(INPUTS).find(a => a.name === 'Spotify').iconName, 'spotify-client');
});

test('isHidden', () => {
    eq(isHidden({'media.role': 'Event'}), true);
    eq(isHidden({'application.id': 'org.PulseAudio.pavucontrol'}), true);
    eq(isHidden({'application.name': 'Spotify', 'media.role': 'music'}), false);
});

test('countRerouted counts apps away from the default sink', () => {
    const sinks = parseSinks(SINKS);
    const apps = parseApps(INPUTS);
    eq(countRerouted(apps, sinks, 'alsa_output.usb-headset.analog-stereo'), 1);
    eq(countRerouted(apps, sinks, 'easyeffects_sink'), 2);
    eq(countRerouted(apps, sinks, 'missing'), 0);
});

print(`\n${passed} passed, ${failures} failed`);
System.exit(failures ? 1 : 0);
