import * as SwitchPrimitive from "@radix-ui/react-switch";
import type { ComponentPropsWithoutRef } from "react";

export type SwitchProps = ComponentPropsWithoutRef<typeof SwitchPrimitive.Root> & {
  "aria-label": string;
};

export function Switch({ className, ...props }: SwitchProps) {
  return (
    <SwitchPrimitive.Root
      {...props}
      className={`group flex h-control-touch min-w-control-touch items-center rounded-round bg-transparent p-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus disabled:cursor-not-allowed disabled:opacity-55 ${className ?? ""}`}
    >
      <span
        className="flex h-switch-track-height w-switch-track-width items-center rounded-round border border-strong bg-surface-muted px-0.5 group-data-[state=checked]:border-accent group-data-[state=checked]:bg-accent"
        aria-hidden="true"
      >
        <SwitchPrimitive.Thumb className="size-switch-thumb rounded-round bg-surface transition-transform duration-150 group-data-[state=checked]:translate-x-switch-thumb-offset motion-reduce:transition-none" />
      </span>
    </SwitchPrimitive.Root>
  );
}
