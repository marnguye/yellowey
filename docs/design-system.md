# Design system

## Tokens and utilities

`src/design-system/tokens.css` is the source of truth for palette, type, spacing, radii, control sizes, status colors, and event colors. Keep semantic values there. `global.css` maps them with Tailwind 4 `@theme inline`; use semantic utilities such as `bg-background`, `text-primary`, `border-border`, and `rounded-control` in components. Keep generated utility names static so Tailwind can detect them.

The system theme follows `prefers-color-scheme`. The development preview can set `data-theme="light"`, `"dark"`, or `"system"` on the document root. System remains the application default, and native form controls use the matching `color-scheme`.

## Components and interactions

Use the typed components in `src/design-system/components`. Editable fields use the shared `ds-field` convention: no resting border, a distinct neutral background on keyboard focus, semantic invalid and disabled states, and a forced-colors focus fallback. Use `data-field-variant="inline"` for transparent property controls; standalone fields use the muted surface. Keep variants and sizes in shared component classes, and retain Radix for keyboard-managed controls and anchored popovers.

## Shared controls

| Component                                        | API                                                                                                                                                                     |
| ------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Button`                                         | `variant` accent, neutral, quiet, danger; `size` compact, regular, touch                                                                                                |
| `IconButton`                                     | `icon`, required `aria-label`, `size`                                                                                                                                   |
| `Input`                                          | native input props                                                                                                                                                      |
| `Switch`, `Checkbox`                             | Radix props, required `aria-label`                                                                                                                                      |
| `Select`                                         | `value`, `options` (`value`, `label`, `shortcut?`, `disabled?`), `onChange`, `label`, `placeholder?`, `size` compact or regular, `disabled`, `invalid`, `showShortcuts` |
| `DatePicker`                                     | `value`, `onChange`, `label`, `variant` field or heading, `minDate`, `maxDate`, `disabled`, `invalid`, `errorMessage`, `locale`, `displayValue`                         |
| `TimePicker`                                     | `value` (`HH:mm`), `onChange`, `label`, `disabled`, `invalid`                                                                                                           |
| `DropdownMenu`, `Dialog`, `Tooltip`, `Separator` | Radix wrappers                                                                                                                                                          |

`Select` is a Radix value listbox, not a menu. With `showShortcuts`, pressing an option's shortcut while open selects it.

`DatePicker` holds date-only values. Browsing months or years never calls `onChange`; only picking a day or Today does. The year list is limited to 60 years either side of the shown year, clipped to the constraints.

`TimePicker` accepts typed `9`, `930`, `9:30` or `09:30`, keeps any minute, and offers hour and quarter-hour columns. Invalid input stays in the field, marks it invalid, blocks form submission and leaves the committed value alone.

Shared classes: `ds-field` (editable fields and triggers), `ds-popover`, `ds-menu-item`, `ds-option`.

Use compact controls on desktop where density helps. Coarse-pointer utilities raise targets to the touch size. Preserve safe-area insets in the application shell. Hover styles must not be required for actions. Respect reduced-motion preferences and keep fonts and assets local.

## Borderless and compact layout

Controls carry no visible border. Buttons use surface color; their transparent border only appears in forced-colors mode. Only hour and week rows keep a line, for alignment. Popovers use shadow, with a border in forced-colors mode.

The `compact:` variant covers narrow (`<= 768px`) and short (`<= 500px` high) viewports. `TimeGrid` density follows its container width. On iOS the native shell disables WebView content inset adjustment, so `AppShell` is the only place that applies safe-area insets.

## Responsive thresholds

Compact is `width <= 768px` or `height <= 500px`. It appears in the `compact` variant (`global.css`), `shared/useCompactLayout.ts` and `AppShell.css`; change them together. Calendar density follows the calendar container (`600px`). Compact layouts show a 56px create button at the bottom right and reserve 80px of scroll space under content.

## Calendar views and gestures

Views are `day`, `2`-`6`, `week` and `month`. Keys `d`, `2`-`6`, `w`, `m` select them. Custom ranges start at the anchor date, weeks start on Monday. Touch and pen gestures live in `useCalendarGestures`: horizontal swipe changes period, tap on empty time proposes a slot, holding then releasing creates an event, and holding an event opens Edit and Delete. Drag-to-move and resize are not implemented.

## Intentional CSS

- `AppShell.css` keeps viewport-height fallback, safe-area environment values, and responsive inspector-state selectors.
- `MonthView.css` keeps four-, five-, and six-week row sizing, selected-day color mixing, and the final-column border rule.
- `TimeGrid.css` keeps runtime column and gutter sizing, hour slot geometry, scroll behavior, and pseudo-element grid/current-time indicators.
- `global.css` owns field hover and focus states so custom inspector fields and shared controls stay consistent.

Ordinary component layout, spacing, type, borders, colors, and states use Tailwind utilities.
