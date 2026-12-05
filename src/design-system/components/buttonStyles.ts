import type { ButtonVariant, ControlSize } from "./Button";

const variants: Record<ButtonVariant, string> = {
  accent:
    "border-transparent bg-accent text-accent-foreground hover:brightness-[0.96] active:brightness-90",
  neutral:
    "border-transparent bg-surface-muted text-primary hover:bg-surface-hover active:bg-accent-subtle",
  quiet:
    "border-transparent bg-transparent text-primary hover:bg-surface-hover active:bg-accent-subtle",
  danger:
    "border-transparent bg-danger-subtle text-danger hover:brightness-95 active:brightness-90",
};

const sizes: Record<ControlSize, string> = {
  compact: "min-h-control-compact px-2 text-xs pointer-coarse:min-h-control-touch",
  regular: "min-h-control-regular px-3 text-sm",
  touch: "min-h-control-touch px-4 text-sm",
};

export function buttonClasses(variant: ButtonVariant, size: ControlSize, className?: string) {
  return [
    "inline-flex items-center justify-center gap-2 rounded-control border font-medium whitespace-nowrap select-none cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus disabled:cursor-not-allowed disabled:opacity-55 disabled:text-disabled",
    sizes[size],
    variants[variant],
    className,
  ]
    .filter(Boolean)
    .join(" ");
}
