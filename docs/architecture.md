# Architecture

React, TypeScript, Tailwind CSS 4, Radix and Tauri 2. Events live in memory; persistence and external providers are not implemented.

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
- `useCalendarNavigation`: selected date, anchor date, view.
- `useEventInspector`: closed, create, details, edit, delete confirmation.
- `useCalendarCommands`: command registry and keyboard binding.
- `useCalendarTouch`: slot draft and event menu on top of `useCalendarGestures`.
- `useEventInspectorForm`: form values, dirty draft, single submission.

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
