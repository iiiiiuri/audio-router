# Changelog

All notable changes to this project are documented here.
The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the
project uses [Semantic Versioning](https://semver.org/).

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

[1.0.1]: https://github.com/iiiiiuri/audio-router/releases/tag/v1.0.1
[1.0.0]: https://github.com/iiiiiuri/audio-router/releases/tag/v1.0.0
