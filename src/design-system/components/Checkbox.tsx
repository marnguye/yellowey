import * as CheckboxPrimitive from "@radix-ui/react-checkbox";
import type { ComponentPropsWithoutRef } from "react";
import { Check } from "lucide-react";

export type CheckboxProps = ComponentPropsWithoutRef<typeof CheckboxPrimitive.Root> & {
  "aria-label": string;
};

export function Checkbox({ className, ...props }: CheckboxProps) {
  return (
    <CheckboxPrimitive.Root
      {...props}
      className={`inline-grid size-control-compact min-w-control-compact place-items-center rounded-sm border border-strong bg-surface p-0 text-accent-foreground cursor-pointer data-[state=checked]:border-accent data-[state=checked]:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus disabled:cursor-not-allowed disabled:text-disabled disabled:opacity-55 pointer-coarse:size-control-touch pointer-coarse:min-w-control-touch ${className ?? ""}`}
    >
      <CheckboxPrimitive.Indicator className="grid place-items-center">
        <Check className="size-icon-sm" aria-hidden="true" />
      </CheckboxPrimitive.Indicator>
    </CheckboxPrimitive.Root>
  );
}
