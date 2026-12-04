# Design system

## Tokens and utilities

`src/design-system/tokens.css` is the source of truth for palette, type, spacing, radii, control sizes, status colors, and event colors. Keep semantic values there. `global.css` maps them with Tailwind 4 `@theme inline`; use semantic utilities such as `bg-background`, `text-primary`, `border-border`, and `rounded-control` in components. Keep generated utility names static so Tailwind can detect them.

The system theme follows `prefers-color-scheme`. The development preview can set `data-theme="light"`, `"dark"`, or `"system"` on the document root. System remains the application default, and native form controls use the matching `color-scheme`.

## Components and interactions

Use the typed components in `src/design-system/components`. Keep variants and sizes in shared component classes, use native `Select` for platform pickers, and retain Radix for keyboard-managed controls and portals. Icons require accessible labels when they stand alone. Preserve visible focus, disabled state, native input behavior, and keyboard operation.

Use compact controls on desktop where density helps. Coarse-pointer utilities raise targets to the touch size. Preserve safe-area insets in the application shell. Hover styles must not be required for actions. Respect reduced-motion preferences and keep fonts and assets local.

## Intentional CSS

- `AppShell.css` keeps viewport-height fallback, safe-area environment values, and responsive inspector-state selectors.
- `MonthView.css` keeps four-, five-, and six-week row sizing, selected-day color mixing, and the final-column border rule.
- `TimeGrid.css` keeps runtime column and gutter sizing, hour slot geometry, scroll behavior, and pseudo-element grid/current-time indicators.
- `EventInspector.css` keeps the title-field hover state limited to hover-capable pointers when the field is not focused.

Ordinary component layout, spacing, type, borders, colors, and states use Tailwind utilities.
