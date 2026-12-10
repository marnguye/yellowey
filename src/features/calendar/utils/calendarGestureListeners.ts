import type { CalendarGesture } from "./calendarGestureSession";

interface CalendarGestureListeners {
  down: (event: PointerEvent) => void;
  move: (event: PointerEvent) => void;
  up: (event: PointerEvent) => void;
  cancel: (event: PointerEvent) => void;
  interrupt: () => void;
  escape: () => void;
  current: () => CalendarGesture | null;
}

export function attachGestureListeners(
  root: HTMLElement,
  listeners: CalendarGestureListeners,
): () => void {
  const controller = new AbortController();
  const { signal } = controller;

  function handleKeyDown(event: KeyboardEvent) {
    const gesture = listeners.current();

    if (event.key === "Escape" && gesture && gesture.phase !== "pending") {
      event.preventDefault();
      event.stopImmediatePropagation();
      listeners.escape();
    }
  }

  function holdScrolling(event: TouchEvent) {
    const gesture = listeners.current();
    const owned =
      gesture && (gesture.phase !== "pending" || gesture.manipulation?.kind.startsWith("resize"));

    if (owned && event.cancelable) {
      event.preventDefault();
    }
  }

  function blockContextMenu(event: Event) {
    const gesture = listeners.current();

    if (gesture && gesture.pointerType !== "mouse") {
      event.preventDefault();
    }
  }

  window.addEventListener("pointerdown", listeners.down, { signal });
  window.addEventListener("pointermove", listeners.move, { signal });
  window.addEventListener("pointerup", listeners.up, { signal });
  window.addEventListener("pointercancel", listeners.cancel, { signal });
  window.addEventListener("lostpointercapture", listeners.cancel, { signal });
  window.addEventListener("blur", listeners.interrupt, { signal });
  window.addEventListener("resize", listeners.interrupt, { signal });
  window.addEventListener("keydown", handleKeyDown, { capture: true, signal });
  document.addEventListener("visibilitychange", listeners.interrupt, { signal });
  root.addEventListener("touchmove", holdScrolling, { passive: false, signal });
  root.addEventListener("contextmenu", blockContextMenu, { signal });

  return () => controller.abort();
}
