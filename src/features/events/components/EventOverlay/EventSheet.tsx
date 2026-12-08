import * as Dialog from "@radix-ui/react-dialog";
import type { ReactNode, RefObject } from "react";

import type { OpenEventOverlayState } from "../../eventOverlay.types";
import { eventOverlayFocus } from "./eventOverlayFocus";
import { eventOverlayLabel } from "./eventOverlayLabels";

interface EventSheetProps {
  state: OpenEventOverlayState | null;
  restoreRef: RefObject<OpenEventOverlayState | null>;
  onDismiss: () => void;
  onEscape: () => void;
  children: ReactNode;
}

export function EventSheet({ state, restoreRef, onDismiss, onEscape, children }: EventSheetProps) {
  return (
    <Dialog.Root open={state !== null} onOpenChange={(open) => !open && onDismiss()}>
      {state && (
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-30 bg-overlay opacity-60" />
          <Dialog.Content
            {...eventOverlayFocus(restoreRef)}
            className="ds-popover ds-sheet-enter fixed inset-x-0 bottom-[var(--keyboard-inset,0px)] z-40 flex max-h-[calc(100dvh_-_var(--keyboard-inset,0px)_-_env(safe-area-inset-top,0px)_-_var(--space-4))] flex-col overflow-visible rounded-t-[var(--ds-radius-sheet)] rounded-b-none pr-[env(safe-area-inset-right,0px)] pb-[env(safe-area-inset-bottom,0px)] pl-[env(safe-area-inset-left,0px)]"
            aria-describedby={undefined}
            data-keyboard-commands={state.mode === "details" || undefined}
            onEscapeKeyDown={(event) => {
              event.preventDefault();

              if (!event.isComposing) {
                onEscape();
              }
            }}
          >
            <Dialog.Title className="sr-only">{eventOverlayLabel(state.mode)}</Dialog.Title>
            {children}
          </Dialog.Content>
        </Dialog.Portal>
      )}
    </Dialog.Root>
  );
}
