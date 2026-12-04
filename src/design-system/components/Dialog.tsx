import * as DialogPrimitive from "@radix-ui/react-dialog";
import type { ReactNode } from "react";
import { Button } from "./Button";

export function Dialog({
  children,
  description,
  title,
  trigger,
}: {
  children: ReactNode;
  description: string;
  title: string;
  trigger: string;
}) {
  return (
    <DialogPrimitive.Root>
      <DialogPrimitive.Trigger asChild>
        <Button>{trigger}</Button>
      </DialogPrimitive.Trigger>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-40 bg-overlay" />
        <DialogPrimitive.Content className="fixed left-1/2 top-1/2 z-[41] max-h-[calc(100dvh_-_var(--space-8))] w-[min(calc(100vw_-_var(--space-8)),_28rem)] -translate-x-1/2 -translate-y-1/2 overflow-auto rounded-panel border border-border bg-surface p-5 text-primary">
          <DialogPrimitive.Title className="m-0 text-lg font-semibold leading-tight">
            {title}
          </DialogPrimitive.Title>
          <DialogPrimitive.Description className="mb-4 mt-2 text-sm text-secondary">
            {description}
          </DialogPrimitive.Description>
          {children}
          <div className="flex justify-end">
            <DialogPrimitive.Close asChild>
              <Button>Close</Button>
            </DialogPrimitive.Close>
          </div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
