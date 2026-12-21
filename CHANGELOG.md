# Changelog

All notable changes to this project are documented here.
The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the
project uses [Semantic Versioning](https://semver.org/).

## [1.0.4] - 2026-12-21

### Added
- Support for GNOME 50 and 51. No code changes were needed; tested on GNOME Shell
  50.6 and 51.2.

## [1.0.3] - 2026-12-15

### Changed
- `run()` in `lib/pactl.js` is no longer exported; it is only used inside the module
  (extensions.gnome.org review).

## [1.0.2] - 2026-12-15

### Changed
- New icon and logo: a speaker splitting into two outputs, crisp at 16 px.
- New screenshot and social preview.

### Fixed
- The tile's menu arrow no longer overflows its grid cell with shell themes that
  force a fixed width on quick toggles (e.g. WhiteSur).

## [1.0.1] - 2026-12-15

### Fixed
- Explicitly disconnect the menu signal and destroy the menu section when the
  extension is disabled (extensions.gnome.org review guidelines).

## [1.0.0] - 2026-12-15

### Added
- "App Audio" Quick Settings tile listing every app that is playing sound.
- Per-app submenu to move the app to any output device, including virtual sinks.
- Live refresh when streams start or stop; paused apps are shown dimmed.
- Tile subtitle with the number of apps playing / rerouted.
- Brazilian Portuguese translation.

[1.0.4]: https://github.com/iiiiiuri/audio-router/releases/tag/v1.0.4
[1.0.3]: https://github.com/iiiiiuri/audio-router/releases/tag/v1.0.3
[1.0.2]: https://github.com/iiiiiuri/audio-router/releases/tag/v1.0.2
[1.0.1]: https://github.com/iiiiiuri/audio-router/releases/tag/v1.0.1
[1.0.0]: https://github.com/iiiiiuri/audio-router/releases/tag/v1.0.0
