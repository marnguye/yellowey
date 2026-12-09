<p align="center">
  <img src="assets/branding/app-banner.png" alt="Yellowey — A keyboard-first calendar for focused planning" width="100%" />
</p>

<p align="center">
  <a href="https://github.com/marnguye/yellowey/releases/latest">Releases</a> ·
  <a href="docs/architecture.md">Architecture</a> ·
  <a href="CHANGELOG.md">Changelog</a> ·
  <a href="LICENSE">License</a>
</p>

---

## Features

- Day, week, and month calendar views
- Vim motions and keyboard-first navigation
- Two-way Google Calendar synchronization
- Multiple accounts and calendars
- Global search and command palette
- Local SQLite storage
- Customizable appearance and keyboard settings
- Automatic macOS updates

## Installation

### Homebrew

```sh
brew install --cask marnguye/tap/yellowey
```

### Manual installation

Download the latest macOS build from [GitHub Releases](https://github.com/marnguye/yellowey/releases/latest).

## Development

Requires Node.js, pnpm, Rust, and Xcode for iOS development.

```sh
pnpm install
pnpm licenses:generate
pnpm tauri dev
```

See the [architecture documentation](docs/architecture.md) for more details.

## License

Yellowey is licensed under the [MIT License](LICENSE).

Third-party dependencies retain their respective licenses.
See [Third-party notices](THIRD_PARTY_NOTICES.md).
