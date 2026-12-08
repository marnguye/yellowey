import type { RefObject } from "react";

import type { OpenEventOverlayState } from "../../eventOverlay.types";
import { restoreEventFocus } from "../../utils/eventAnchor";

export function eventOverlayFocus(restoreRef: RefObject<OpenEventOverlayState | null>) {
  return {
    onOpenAutoFocus: (event: Event) => {
      event.preventDefault();
    },

    onCloseAutoFocus: (event: Event) => {
      event.preventDefault();

      const state = restoreRef.current;
      restoreRef.current = null;

      const active = document.activeElement;

      if (
        !active ||
        !active.isConnected ||
        active === document.body ||
        active === document.documentElement
      ) {
        restoreEventFocus(state);
      }
    },
  };
}
