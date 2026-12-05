# Design system

## Tokens and utilities

`src/design-system/tokens.css` is the source of truth for palette, type, spacing, radii, control sizes, status colors, and event colors. Keep semantic values there. `global.css` maps them with Tailwind 4 `@theme inline`; use semantic utilities such as `bg-background`, `text-primary`, `border-border`, and `rounded-control` in components. Keep generated utility names static so Tailwind can detect them.

The system theme follows `prefers-color-scheme`. The development preview can set `data-theme="light"`, `"dark"`, or `"system"` on the document root. System remains the application default, and native form controls use the matching `color-scheme`.

## Components and interactions

Use the typed components in `src/design-system/components`. Editable fields use the shared `ds-field` convention: no resting border, a distinct neutral background on keyboard focus, semantic invalid and disabled states, and a forced-colors focus fallback. Use `data-field-variant="inline"` for transparent property controls; standalone fields use the muted surface. Keep variants and sizes in shared component classes, and retain Radix for keyboard-managed controls and anchored popovers.

`DatePicker` accepts a controlled `YYYY-MM-DD` value and never converts it to a timestamp. It uses shared local calendar-date utilities, a Monday-first roving-focus grid, and an anchored Radix Popover. Opening or browsing dates does not change the controlled value; only selecting a day or Today calls `onChange`.

Use compact controls on desktop where density helps. Coarse-pointer utilities raise targets to the touch size. Preserve safe-area insets in the application shell. Hover styles must not be required for actions. Respect reduced-motion preferences and keep fonts and assets local.

## Borderless and compact layout

Controls carry no visible border. Buttons use surface color; their transparent border only appears in forced-colors mode. Popovers, grid lines and region separators keep borders because they carry structure.

The `compact:` variant covers narrow (`<= 768px`) and short (`<= 500px` high) viewports. `TimeGrid` density follows its container width. On iOS the native shell disables WebView content inset adjustment, so `AppShell` is the only place that applies safe-area insets.

## Calendar views and gestures

Views are `day`, `2`-`6`, `week` and `month`. Keys `d`, `2`-`6`, `w`, `m` select them. Custom ranges start at the anchor date, weeks start on Monday. Touch and pen gestures live in `useCalendarGestures`: horizontal swipe changes period, tap on empty time proposes a slot, holding then releasing creates an event.

## Intentional CSS

- `AppShell.css` keeps viewport-height fallback, safe-area environment values, and responsive inspector-state selectors.
- `MonthView.css` keeps four-, five-, and six-week row sizing, selected-day color mixing, and the final-column border rule.
- `TimeGrid.css` keeps runtime column and gutter sizing, hour slot geometry, scroll behavior, and pseudo-element grid/current-time indicators.
- `global.css` owns field hover and focus states so custom inspector fields and shared controls stay consistent.

Ordinary component layout, spacing, type, borders, colors, and states use Tailwind utilities.
