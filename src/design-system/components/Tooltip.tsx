import * as TooltipPrimitive from "@radix-ui/react-tooltip";
import type { ReactNode } from "react";

export function Tooltip({ children, content }: { children: ReactNode; content: string }) {
  return (
    <TooltipPrimitive.Provider delayDuration={350}>
      <TooltipPrimitive.Root>
        <TooltipPrimitive.Trigger
          type="button"
          className="inline-grid size-control-regular min-w-control-regular place-items-center rounded-control border-0 bg-transparent p-0 text-secondary cursor-pointer hover:bg-surface-hover hover:text-primary focus-visible:bg-focus-background pointer-coarse:size-control-touch pointer-coarse:min-w-control-touch"
          aria-label={content}
        >
          {children}
        </TooltipPrimitive.Trigger>
        <TooltipPrimitive.Portal>
          <TooltipPrimitive.Content
            className="z-30 max-w-64 rounded-panel bg-surface px-3 py-2 text-sm leading-normal text-primary"
            sideOffset={6}
          >
            {content}
          </TooltipPrimitive.Content>
        </TooltipPrimitive.Portal>
      </TooltipPrimitive.Root>
    </TooltipPrimitive.Provider>
  );
}
