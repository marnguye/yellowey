import type { RefObject } from "react";

import type { OpenEventOverlayState } from "../../eventOverlay.types";
import { restoreEventFocus } from "../../utils/eventAnchor";

export function eventOverlayFocus(restoreRef: RefObject<OpenEventOverlayState | null>) {
  return {
    onOpenAutoFocus: (event: Event) => event.preventDefault(),
    onCloseAutoFocus: (event: Event) => {
      event.preventDefault();

      if (!document.activeElement || document.activeElement === document.body) {
        restoreEventFocus(restoreRef.current);
      }
    },
  };
}
