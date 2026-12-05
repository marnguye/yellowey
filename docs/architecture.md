# Architecture

React, TypeScript, Tailwind CSS 4, Radix and Tauri 2. Events persist in a local SQLite database. External providers are not implemented.

## Layout

```text
src/
├── app/                  commands, keyboard, layouts
├── design-system/        components, showcase, tokens.css, global.css
├── features/
│   ├── application-info/
│   ├── calendar/         CalendarScreen, components, hooks, utils, calendar.types.ts
│   └── events/           components, hooks, utils, event.types.ts
├── platform/tauri/       Tauri command wrappers
└── shared/               date primitives, formatters, media query hook
```

## Boundaries

- `app` composes features. Features use `design-system` and `shared`.
- `design-system` imports only itself and `shared`. `shared` imports only itself. ESLint enforces both.
- `calendar` depends on the `events` contracts: `event.types`, `eventRange`, `useCalendarEvents`, `useEventInspector`, `EventInspector`.
- `app/commands/command.types.ts` and `app/keyboard` are the one place features and `app` share types. `keybindings.ts` reads the calendar view definitions.
- Circular imports are not allowed. There is no automated check; the only mutual references are type-only.

## Naming

- Components: `PascalCase.tsx`. Hooks: `useThing.ts`. Utilities: `camelCase.ts`. Tests: `<source>.test.ts(x)`. Styles: `<Component>.css`.
- A component folder holds a primary component of the same name. Children carry the parent prefix.
- Single-file components in `design-system/components` stay flat.

## State

- `CalendarScreen` composes; it owns Vim mode and schedule visibility.
- `useCalendarEvents`: the only event collection, its load state and mutations.
- `useCalendarNavigation`: selected date, anchor date, view.
- `useEventInspector`: closed, create, details, edit, delete confirmation.
- `useCalendarCommands`: command registry and keyboard binding.
- `useCalendarTouch`: slot draft and event menu on top of `useCalendarGestures`.
- `useEventInspectorForm`: form values, dirty draft, single submission.

## Storage

```text
App → EventRepository (features/events/repositories)
        ├── platform/tauri/tauriEventRepository → IPC → src-tauri/src/events → SQLite
        └── memoryEventRepository (browser development and tests only)
```

- `App` picks the repository. A production build always uses the native one; nothing falls back to memory when storage fails.
- Rust (`src-tauri/src/database`, `src-tauri/src/events`) owns the file, SQL, migrations and transactions. No command accepts SQL, table names or paths.
- Dependency: `rusqlite` with `bundled` SQLite and default features off, so every platform runs the same SQLite and no JavaScript SQL layer exists. `uuid` creates version 4 IDs; `time` parses and normalizes timestamps.
- One connection behind a mutex, opened on first use, used from `spawn_blocking`. `foreign_keys` on, 5 s busy timeout, WAL journal with `synchronous=FULL`, so a reported success is on disk. `fullfsync` is not enabled.

### Repository and commands

| Repository          | Command        | Result        |
| ------------------- | -------------- | ------------- |
| `list()`            | `list_events`  | all events    |
| `create(input)`     | `create_event` | stored record |
| `update(id, input)` | `update_event` | stored record |
| `delete(id)`        | `delete_event` | nothing       |

There is no read-by-ID: nothing needs it. `update` replaces the whole event, so a later move or resize sends the original snapshot with a new range through the same call; restoring or undoing sends the snapshot back. Keep gesture previews outside the event collection and commit once.

### Schema

`src-tauri/migrations/0001_create_events.sql`, a `STRICT` table `events`:

- `id` UUID primary key, `title`, `all_day`, `location`, `description`.
- All-day events use `start_date` / `end_date` (`YYYY-MM-DD`, end exclusive). Timed events use `starts_at` / `ends_at` (UTC, `YYYY-MM-DDTHH:MM:SS.sssZ`). A `CHECK` allows exactly one pair, with end after start.
- `created_at`, `updated_at`: UTC, kept by the backend and not sent to the UI.
- Only the primary key index: every query is a full list or by ID.

Calendar ownership and external identifiers will arrive as new migrations.

### Migrations

`PRAGMA user_version` holds the applied count. Each migration runs with its version bump in one immediate transaction. A newer version than the app knows is refused without writing. To change the schema, append a file to `MIGRATIONS`; never edit a released one or drop user data.

### Errors and validation

- Commands return `{ code, message }`: `INVALID_EVENT`, `EVENT_NOT_FOUND`, `UNSUPPORTED_SCHEMA`, `STORAGE_FAILED`. Messages carry no SQL, paths or event content, and nothing is logged.
- A database that cannot be opened is left untouched. The UI shows the message with Try again.
- Rust validates all input again. `eventValidation.fixtures.json` is run by both TypeScript and Rust tests; add cases there when rules change.
- Mutations are queued in request order. The editor stays open with its draft until the write commits.

### Location, protection, backup

- `<app data directory>/yellowey.sqlite3` plus `-wal` and `-shm`. macOS: `~/Library/Application Support/app.yellowey.calendar/`. iOS: the app container's `Library/Application Support/app.yellowey.calendar/`.
- It survives restarts and updates that keep the bundle identifier. Deleting the iOS app deletes it.
- The database is not encrypted by Yellowey. It relies on the OS sandbox and disk protection. The unsandboxed macOS build leaves it readable by other processes of the same user.
- There is no export or backup feature. OS backups may include the file; restore has not been tested.

### Loading

All events load once; mutations apply the returned record without reloading. Measured natively (release, Apple Silicon): 10,000 events list in about 6 ms. Rendering is the limit first, because the Timeline renders every upcoming event. Add range queries (overlap, so ongoing multi-day events stay) or list virtualization when collections reach thousands.

## Dates

- `shared/calendarDate.ts`: local calendar-day arithmetic.
- `shared/dateKeys.ts`: keyboard movement in date grids.
- `events/utils/eventDate.ts`: timestamp validation, wall-clock to ISO (rejects DST gaps and overlaps), UTC date-only arithmetic.
- `events/utils/eventRange.ts`: occurrence and ordering rules.

## File size exceptions

ESLint warns above 200 non-blank lines.

- `useCalendarGestures.ts`: one pointer state machine; splitting would share mutable gesture state across files.
- Test files and `tokens.css` are exempt.

## Native

`src-tauri/src/lib.rs` disables WKWebView content inset adjustment on iOS so CSS `env()` safe areas are applied once, by `AppShell`.

`src-tauri/Info.ios.plist` declares `UIApplicationSceneManifest`. Without it the tao window keeps portrait safe-area insets after rotation.
