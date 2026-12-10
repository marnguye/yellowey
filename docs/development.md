# Development and preflight

## Toolchain

- Node.js 24.24.0, pinned in `.node-version` and CI.
- pnpm 12.25.1, pinned by `package.json` `packageManager`.
- Rust 1.97.1 with `clippy` and `rustfmt`, pinned in `rust-toolchain.toml`.
- cargo-deny 0.20.2 and cargo-about 0.9.3 for license policy and bundled notices.
- macOS native builds use Xcode 27 and both `aarch64-apple-darwin` and `x86_64-apple-darwin` Rust targets.

Install Node with your version manager, then run `corepack enable`. Install Rust through rustup. On macOS, install Xcode 27 and select it with `sudo xcode-select --switch /Applications/Xcode.app`; install universal targets with `rustup target add aarch64-apple-darwin x86_64-apple-darwin`. iOS and Android targets remain opt-in for their platform workflows.

Install license tools with `cargo install cargo-deny --version 0.20.2 --locked` and `cargo install cargo-about --version 0.9.3 --features cli --locked`. `./deploy check` installs these exact versions inside its temporary Cargo home instead of changing global tools.

## Daily work

```sh
pnpm install --frozen-lockfile
pnpm tauri dev
pnpm check
```

`pnpm check` runs lint, formatting, TypeScript, Vitest, frontend build, license policy/resource generation, Rust formatting/Clippy/tests, and Playwright WebKit smoke tests. It uses `CI=true` and `TZ=UTC`. License generation follows frontend build because it inspects the production bundle. Tauri's native `beforeBuildCommand` uses the same order. Generated `src-tauri/resources/licenses/` stays ignored.

Install the repository pre-push hook with `./deploy hooks install`. Installation is idempotent and refuses to replace a different `core.hooksPath`. Remove it with `./deploy hooks uninstall`. Hooks can be bypassed; required remote CI remains the enforcement boundary.

## Deployment CLI

| Command                                | Effect                                                                                                                                                       |
| -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `./deploy doctor`                      | Check pinned runtimes, license tools, Xcode, SDK, universal targets, Git and disk space.                                                                     |
| `./deploy check`                       | Validate exact committed `HEAD` in a temporary detached worktree. Dirty main checkout changes are excluded and reported.                                     |
| `./deploy build`                       | Run checks, make unsigned universal `.app` and DMG, verify metadata/resources/architectures/integrity. Store artifacts in ignored `artifacts/<commit-sha>/`. |
| `./deploy`                             | Require clean tree, run build, show exact SHA/destination, then require interactive push confirmation.                                                       |
| `./deploy status`                      | Show local state/record, exact-SHA GitHub CI status, and tag status. Unavailable remote data stays `unknown`.                                                |
| `./deploy hooks install\|uninstall`    | Manage only Yellowey's repository hook setting.                                                                                                              |
| `./deploy release patch\|minor\|major` | Confirm and reuse existing release preparation; no commit/tag/push/publish.                                                                                  |
| `./deploy release tag`                 | Require clean main, exact local release preflight, successful exact-SHA CI, a new immutable version tag, and explicit confirmation.                          |
| `./deploy help`                        | Print concise usage and side effects.                                                                                                                        |

`./deploy check` and `./deploy build` snapshot `HEAD` before creating a detached worktree with `git worktree add`; no files from the current working tree are copied. The temporary checkout, pnpm store, Cargo home/target, browser download and test outputs are removed after the run. Only successful clean-commit validation records persist under `~/.cache/yellowey/validation/`. Local build artifacts persist under `artifacts/<sha>/`; remove that exact ignored directory when no longer needed.

## Browser checks

```sh
pnpm exec playwright install webkit
pnpm test:browser
```

Playwright uses WebKit, Vite's development app, fixed date/preferences and existing in-memory development repositories. It never uses the native SQLite repository or a Google account. The smoke suite checks app startup, calendar view keyboard navigation, event creation/details/cancellation, month event placement and header/date-column geometry. It tests committed behavior only; multi-day span assertions can be added after the calendar layout changes merge. Browser tests do not establish native WKWebView, physical trackpad momentum or iOS gesture behavior.

## CI failure diagnosis

CI stages are named in output. For license failures, confirm the frontend build passed before `pnpm licenses:generate`; inspect `scripts/licenses/` and keep generated reports ignored. For Rust failures, check the exact rust-toolchain file and Cargo lock, then rerun `cargo fetch --locked --manifest-path src-tauri/Cargo.toml` and `pnpm check`. WebKit traces/screenshots are retained for seven days only on failed GitHub Actions runs; they contain deterministic fixture data.

CI runs on the GitHub-hosted `xcode-27` arm64 image. GitHub updates hosted image patches over time; local SDK patch versions may differ. The image includes Xcode 27 and Apple SDKs, but local developer machines still need the same major version for native equivalence.
