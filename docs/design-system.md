# Design system

## Tokens and utilities

`src/design-system/tokens.css` is the source of truth for palette, type, spacing, radii, control sizes, status colors, and event colors. Keep semantic values there. `global.css` maps them with Tailwind 4 `@theme inline`; use semantic utilities such as `bg-background`, `text-primary`, `border-border`, and `rounded-control` in components. Keep generated utility names static so Tailwind can detect them.

The system theme follows `prefers-color-scheme`. The `appearance` preference sets `data-theme="light"`, `"dark"`, or `"system"` on the document root; nothing else writes it. System remains the application default, and native form controls use the matching `color-scheme`.

## Components and interactions

Use the typed components in `src/design-system/components`. Editable fields use the shared `ds-field` convention: no resting border, a distinct neutral background on keyboard focus, semantic invalid and disabled states, and a forced-colors focus fallback. Use `data-field-variant="inline"` for transparent property controls; standalone fields use the muted surface. Keep variants and sizes in shared component classes, and retain Radix for keyboard-managed controls and anchored popovers.

## Shared controls

| Component                                        | API                                                                                                                                                                                                                                             |
| ------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Button`                                         | `variant` accent, neutral, quiet, danger; `size` compact, regular, touch                                                                                                                                                                        |
| `IconButton`                                     | `icon`, required `aria-label`, `size`                                                                                                                                                                                                           |
| `Input`                                          | native input props                                                                                                                                                                                                                              |
| `Switch`, `Checkbox`                             | Radix props, required `aria-label`                                                                                                                                                                                                              |
| `Select`                                         | `value`, `options` (`value`, `label`, `shortcut?`, `disabled?`), `onChange`, `label`, `placeholder?`, `size` compact or regular, `disabled`, `invalid`, `showShortcuts`                                                                         |
| `DatePicker`                                     | `value` and callbacks use ISO date-only strings; `dateFormat` controls numeric display, `displayValue` preserves contextual labels; also `label`, `variant`, `minDate`, `maxDate`, `disabled`, `invalid`, `errorMessage`, `locale`, `weekStart` |
| `TimePicker`                                     | `value` (`HH:mm`), `onChange`, `label`, `format` 24h or 12h, `disabled`, `invalid`                                                                                                                                                              |
| `DropdownMenu`, `Dialog`, `Tooltip`, `Separator` | Radix wrappers                                                                                                                                                                                                                                  |

`Select` is a Radix value listbox, not a menu. With `showShortcuts`, typing an option's shortcut while open selects it; multi-key shortcuts such as `g2` are matched within one second.

`DropdownMenu` accepts either a labeled Button trigger or an accessible icon trigger. Its item model supports disabled, separated and destructive actions while retaining Radix focus and keyboard behavior. `Dialog` keeps its default Close action for existing consumers; custom-footer dialogs can set `showCloseButton={false}` and use `onCloseAutoFocus` when the triggering control may no longer exist.

`DatePicker` holds date-only values as ISO strings. `dateFormat` is passed by application features; design-system code does not read preferences. Browsing months or years never calls `onChange`; only picking a day or Today does. The year list is limited to 60 years either side of the shown year, clipped to the constraints.

`TimePicker` accepts typed `9`, `930`, `9:30` or `09:30`, keeps any minute, and offers hour and quarter-hour columns. With `format="12h"` it shows `9:30 AM`, accepts `9:30 pm`, `9p` or `12am` (12 AM is 00:00, 12 PM is 12:00) as well as 24-hour entries, and adds an AM or PM column; the value stays `HH:mm`. Invalid input stays in the field, marks it invalid, blocks form submission and leaves the committed value alone.

Calendar visibility uses a calendar-colored 16px indicator inside a 32px button target. Keep this control local to the calendar sidebar; it does not change the shared `Checkbox` appearance.

Shared classes: `ds-field` (editable fields and triggers), `ds-popover`, `ds-menu-item`, `ds-option`.

Use compact controls on desktop where density helps. Coarse-pointer utilities raise targets to the touch size. Preserve safe-area insets in the application shell. Hover styles must not be required for actions. Respect reduced-motion preferences and keep fonts and assets local.

## Borderless and compact layout

Controls carry no visible border. Buttons use surface color; their transparent border only appears in forced-colors mode. Only hour and week rows keep a line, for alignment. Popovers use shadow, with a border in forced-colors mode.

The `compact:` variant covers narrow (`<= 768px`) and short (`<= 500px` high) viewports. `TimeGrid` density follows its container width. On iOS the native shell disables WebView content inset adjustment, so `AppShell` is the only place that applies safe-area insets.

## Responsive thresholds

Compact is `width <= 768px` or `height <= 500px`. It appears in the `compact` variant (`global.css`), `shared/useCompactLayout.ts` and `AppShell.css`; change them together. Calendar density follows the calendar container (`600px`). Compact layouts show a 56px create button at the bottom right and reserve 80px of scroll space under content.

## Calendar views and gestures

Views are `day`, `2`-`6`, `week` and `month`. Keys `d`, `g2`-`g6`, `w`, `m` select them; digits are counts. Custom ranges start at the anchor date, weeks start on Monday. Day, custom ranges, Week and Month page horizontally with the neighbouring period following the finger. A flick (0.4 px/ms over at least 32px) or a drag past 35% of the width (at most 240px) changes period; a reversal or shorter drag returns. Settling takes 160–260ms with `cubic-bezier(0.2, 0.8, 0.2, 1)`; reduced motion switches immediately. Mouse and trackpad do not page; use the toolbar or keyboard.

- Desktop: drag an event by any segment to move it, drag the top edge of its first segment or the bottom edge of its last to resize, drag empty time across days to create. Drag in the all-day row or in Month to create a date range.
- Touch: hold an event for Edit, Resize and Delete; hold and move to drag it; hold empty time, the all-day row or a Month day, then move, to create a range. Resize shows touch-sized handles until the next tap or swipe.
- The source is dimmed and the preview shows the proposed times without a strong shadow. An invalid destination says it cannot be dropped.
- After a save a notice offers Undo; failures are announced as alerts.
- Keyboard users reschedule through the editor.
- A completed move or resize does not open the event.

See [architecture.md](architecture.md#calendar-interactions) for ownership and persistence.

## Events and event overlay

- `ds-event` is the shared event surface (time grid, all-day row, month): a soft mix of the calendar display color, a 2px calendar-color bar, and primary text. Selected and focused events take a separate focus-colour outline. The Timeline keeps its dot and subtle selected background.
- Draft block: dashed focus outline over a light mix of the selected/default calendar color, with live title and time range, one segment per visible day ("10:00 –", "– 14:15" on the continuing edges); a Month or all-day draft is a dashed chip per week row. Drag and resize previews retain the event calendar color; the dragged source is dimmed.
- Day separators: 1px `--border` pseudo-elements in header, all-day and timed columns of Week and 2–6 days. They take no layout space and no pointer events. Day view has none.
- Popover: 22rem (viewport bound), 8px beside the anchor, flips and shifts, no arrow or backdrop. If neither side has room it overlaps a wide anchor.
- Sheet: bottom aligned above the keyboard inset, safe-area padding, dimmed backdrop, tap outside to dismiss. No swipe-to-dismiss.
- Editor is one compact column with icon rows. Details show only filled fields.
- Motion: 120ms fade with 4px rise (popover), 160ms slide (sheet); reduced motion disables both. No exit animation.

## Intentional CSS

- `AppShell.css` keeps viewport-height fallback and safe-area environment values.
- `MonthView.css` keeps four-, five-, and six-week row sizing, selected-day color mixing, and the final-column border rule.
- `TimeGrid.css` keeps day separators, the draft block, runtime column and gutter sizing, hour slot geometry, scroll behavior, and pseudo-element grid/current-time indicators.
- `CalendarPager.css` keeps the three-page track.
- `global.css` owns field hover and focus states so custom editor fields and shared controls stay consistent. It also owns `ds-event` and the overlay entry animations.

Ordinary component layout, spacing, type, borders, colors, and states use Tailwind utilities.

## Keyboard interface

- Status bar: the mode label (`NORMAL`, `VISUAL`, `VISUAL LINE`, `INSERT`, `COMMAND`, plus `· EVENTS` inside event focus) in a button that toggles Vim mode, a fixed-width pending-key readout so typing a count never shifts the layout, and context hints derived from the binding registry. Hints are hidden on narrow screens.
- Cursor: a `--focus-ring` outline over a faint accent fill, one 15-minute slot tall in the selected column of timed views and an inset ring on the selected day in Month. It is `aria-hidden`; the mode label carries the state. It is hidden when Vim mode is off or the editor is open.
- Keyboard selection reuses the dashed draft preview of drag-to-create.
- Command line: replaces the hints in the status bar, `:` prefix, monospace, errors in `--danger` in a status region, suggestions in a listbox above the bar.
- Shortcut reference: the Shortcuts sidebar panel, generated from the binding registry and grouped by purpose. Each row is a description on the left and a `kbd` on the right; rows that apply only to Visual modes say so. Application accelerators and the command line table follow, then the note that counts apply only to motions.
- Sidebar panels: `SidebarPanelHeader` (Back, title) is shared by Settings and Shortcuts. The footer navigation holds Calendar, Keyboard shortcuts and Settings icon buttons with a native tooltip (`title`) and `aria-current="page"` on the active one.
- Settings: compact vertical sections (Appearance, Calendar, Visible hours, Accounts, Keyboard, Updates and About). Accounts is a flat list separated by subtle rules, with provider identity, connection and sync status, direct synchronization, and secondary account actions in the shared dropdown. Avoid account cards and status badges.

## Updates

The update snackbar is non-modal and uses shared buttons. It appears only for approval-required minor and major releases; automatic patch downloads stay quiet. Settings owns check, download, progress, retry and explicit install actions. Release notes are rendered as plain text. The snackbar dismissal is scoped to the detected version.
