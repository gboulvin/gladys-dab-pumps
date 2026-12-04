# Changelog

All notable changes to this integration are documented in this file. The format
follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project
uses [semantic versioning](https://semver.org/).

Describe each change under `## [Unreleased]` as you make it. The Release
workflow moves that section under the version it ships, and the section becomes
the notes of the version's GitHub Release.

## [Unreleased]

## [1.1.0] - 2026-12-04

### Added

- First version of the DAB Pumps integration, created from the Gladys JavaScript template.
- DAB Live / DConnect cloud client (e-mail and password), one device per pump with state, pressure, flow, power, alarm, alarm message and online features.
- Scene triggers `pump_alarm` and `pump_connection`, scene action `refresh_pumps`, dashboard widget `pumps_status`, and a "Test the connection" button.
- Manifest texts, messages and documentation in English, French, German and Spanish; real catalog descriptions.

### Changed

- `@gladysassistant/integration-sdk` is on its latest version (0.16.1).

### Removed

- The template demo code (weather station, light, plug, switch, motion sensor, camera) with its tests and manifest entries.

[Unreleased]: https://github.com/gboulvin/gladys-dab-pumps/compare/v1.1.0...HEAD
[1.1.0]: https://github.com/gboulvin/gladys-dab-pumps/releases/tag/v1.1.0
