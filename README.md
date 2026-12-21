<div align="center">

<img src="assets/social-preview.png" alt="Audio Router: pick the output device of each app, right from GNOME Quick Settings" width="100%">

[![CI](https://github.com/iiiiiuri/audio-router/actions/workflows/ci.yml/badge.svg)](https://github.com/iiiiiuri/audio-router/actions/workflows/ci.yml)
[![Release](https://img.shields.io/github/v/release/iiiiiuri/audio-router?sort=semver)](https://github.com/iiiiiuri/audio-router/releases)
[![GNOME Extensions](https://img.shields.io/badge/extensions.gnome.org-Audio_Router-4A86CF?logo=gnome&logoColor=white)](https://extensions.gnome.org/extension/12364/audio-router/)
[![GNOME Shell](https://img.shields.io/badge/GNOME_Shell-46_|_47_|_48_|_49_|_50_|_51-4A86CF?logo=gnome&logoColor=white)](https://extensions.gnome.org/extension/12364/audio-router/)
[![License: GPL v2+](https://img.shields.io/badge/License-GPL_v2+-blue.svg)](LICENSE)
[![Buy Me a Coffee](https://img.shields.io/badge/Buy_me_a_coffee-iiiiiuri-FFDD00?logo=buymeacoffee&logoColor=black)](https://buymeacoffee.com/iiiiiuri)

</div>

---

GNOME lets you pick **one** output device for the whole system. Audio Router adds an
**App Audio** tile to Quick Settings so you can send *each app* somewhere else:
music to the soundbar, calls to the headset, chat notifications to the speakers, all
at the same time and without opening a separate mixer.

## Features

- 🎧 **Per-app output**: every app that is playing sound is listed with the device it uses;
  pick another one from its submenu.
- 💾 **Remembered**: the sound server stores the choice per app, so the app goes back to
  the same device the next time it plays.
- ⚡ **Live**: the list updates as apps start and stop playing, and paused apps are shown dimmed.
- 🧭 **At a glance**: the tile tells you how many apps are playing and how many are
  rerouted away from the default device.
- 🎛️ **Works with virtual devices** such as the [Easy Effects](https://github.com/wwmm/easyeffects)
  sink, so you can choose which apps get effects.
- 🌍 Native GNOME look, light on resources (nothing runs while the menu is closed), translatable.

## Requirements

- GNOME Shell **46 to 51**
- **PipeWire** (with `pipewire-pulse`) or **PulseAudio**
- The `pactl` command:

  | Distribution | Package |
  | --- | --- |
  | Ubuntu / Debian | `pulseaudio-utils` (installed by default on Ubuntu) |
  | Fedora | `pulseaudio-utils` |
  | Arch Linux | `libpulse` |
  | openSUSE | `pulseaudio-utils` |

## Installation

### From extensions.gnome.org (recommended)

[<img src="https://raw.githubusercontent.com/andyholmes/gnome-shell-extensions-badge/master/get-it-on-ego.svg" alt="Get it on GNOME Extensions" height="100">](https://extensions.gnome.org/extension/12364/audio-router/)

Install it with one click on [extensions.gnome.org](https://extensions.gnome.org/extension/12364/audio-router/)
or from the **Extension Manager** app. New versions are reviewed by the GNOME team
before they appear there, so the latest release may show up on GitHub first.

### From a release

1. Download `audio-router@iiiiiuri.github.io.shell-extension.zip` from the
   [latest release](https://github.com/iiiiiuri/audio-router/releases/latest).
2. Install and enable it:

   ```bash
   gnome-extensions install --force audio-router@iiiiiuri.github.io.shell-extension.zip
   ```

3. Log out and back in (required on Wayland), then:

   ```bash
   gnome-extensions enable audio-router@iiiiiuri.github.io
   ```

### From source

```bash
git clone https://github.com/iiiiiuri/audio-router.git
cd audio-router
./scripts/build.sh --install
```

Then log out and back in and run `gnome-extensions enable audio-router@iiiiiuri.github.io`.

## Usage

<img src="assets/screenshot.png" alt="The App Audio menu in Quick Settings, listing apps with the device each one plays on" width="394" align="right">

1. Open **Quick Settings** (top-right corner of the screen).
2. Click the arrow next to **App Audio**.
3. Open an app's submenu and choose a device.

The device next to each app name is the one it is using right now. When the tile is
highlighted, at least one app is playing somewhere other than the default device.

> [!TIP]
> Apps only show up while they have an audio stream open. To set up an app that is
> silent, start playing something first.

## How it works

Audio Router asks the sound server for the list of playing streams (`pactl list
sink-inputs`) and moves the streams of an app with `pactl move-sink-input`. PipeWire
(through WirePlumber) and PulseAudio remember that move per application and restore it
the next time the app opens a stream, the same way `pavucontrol` does. There is no
background process: the list is refreshed only while the menu is open or when GNOME
reports that a stream was added or removed.

## Troubleshooting

<details>
<summary><b>An app jumps back to "Easy Effects Sink" after I move it</b></summary>

Easy Effects grabs every app by default. Turn off **Process all output streams** in
Easy Effects' preferences, or exclude the app in its **Players** tab. Then pick
*Easy Effects Sink* in Audio Router only for the apps that should get effects.
</details>

<details>
<summary><b>Menu arrows overflow or look like an empty bar (WhiteSur and similar themes)</b></summary>

Some shell themes give every `.quick-toggle` a fixed width, which on GNOME 46+ pushes the
arrow of *every* menu toggle (Wired, VPN, Bluetooth...) out of its cell. Audio Router
protects its own tile; to fix the others, add this to the end of the theme's
`gnome-shell.css` and reload the theme (or log out and back in):

```css
.quick-menu-toggle .quick-toggle { min-width: 0; max-width: 1000px; }
```
</details>

<details>
<summary><b>The tile says "pactl not found"</b></summary>

Install the package listed in [Requirements](#requirements) and log out and back in.
</details>

<details>
<summary><b>Several apps share one name (for example two Firefox windows)</b></summary>

Streams are grouped by the name the app reports, so they are moved together. To keep a
web app apart, start it in its own browser profile with a different name, e.g.
`PULSE_PROP_OVERRIDE="application.name='Google Chat'" firefox -P chat --no-remote`.
</details>

## Development

```bash
npm install          # ESLint
npm run lint         # lint
npm test             # unit tests (needs gjs)
npm run build        # build dist/*.shell-extension.zip
npm run install-ext  # build and install for the current user
npm run pot          # refresh po/audio-router.pot after changing UI strings
```

Test without logging out, in a nested GNOME Shell window:

```bash
dbus-run-session -- gnome-shell --nested --wayland
```

Project layout:

```
extension/          the extension itself (what ends up in the zip)
  extension.js      Quick Settings tile and menu
  lib/model.js      parsing of pactl output (pure, unit tested)
  lib/pactl.js      async pactl wrapper
  icons/            symbolic icon
po/                 translations
tests/              gjs unit tests
scripts/            build and CI helpers
```

### Translations

Translations live in [`po/`](po). To add a language:

```bash
msginit -l <lang> -i po/audio-router.pot -o po/<lang>.po
```

Translate the strings and open a pull request. Currently available: Portuguese (Brazil).

### Releasing

1. Bump `version` in `package.json` and `version-name` in `extension/metadata.json`,
   and update [CHANGELOG.md](CHANGELOG.md).
2. Commit, then tag and push: `git tag v1.0.1 && git push --tags`.
3. The **Release** workflow tests, builds and publishes the zip on GitHub Releases.
4. Upload the same zip at [extensions.gnome.org/upload](https://extensions.gnome.org/upload/).

## Support

If Audio Router saves you a trip to the mixer, consider buying me a coffee ☕

<a href="https://buymeacoffee.com/iiiiiuri"><img src="https://img.buymeacoffee.com/button-api/?text=Buy me a coffee&emoji=☕&slug=iiiiiuri&button_colour=FFDD00&font_colour=000000&font_family=Inter&outline_colour=000000&coffee_colour=ffffff" alt="Buy me a coffee" height="48"></a>

Bug reports and ideas are welcome in [Issues](https://github.com/iiiiiuri/audio-router/issues).

## License

[GPL-2.0-or-later](LICENSE), the same license as GNOME Shell.
