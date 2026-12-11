import type { CalendarGesturePoint } from "./calendarZoomGeometry";
import { getPointerDistance } from "./calendarZoomGeometry";
import { TIME_GRID_ZOOM } from "./calendarZoomConfig";
import { normalizeWheelDelta } from "./calendarWheelPaging";
import type { createCalendarPinchSession } from "./calendarPinchSession";

type PinchSource = "touch" | "native" | "wheel";

type PinchSession = ReturnType<typeof createCalendarPinchSession>;

interface PinchListenerOptions {
  root: HTMLElement;
  canZoom: () => boolean;
  createSession: () => PinchSession;
  onStart: () => void;
}

type NativeGestureEvent = Event & {
  scale?: number;
  clientX?: number;
  clientY?: number;
};

const WHEEL_END_MS = 240;

export function attachCalendarPinchListeners({
  root,
  canZoom,
  createSession,
  onStart,
}: PinchListenerOptions) {
  const controller = new AbortController();
  const { signal } = controller;

  const pointers = new Map<number, CalendarGesturePoint>();

  let source: PinchSource | null = null;
  let session: PinchSession | null = null;
  let startDistance = 0;
  let wheelDistance = 0;
  let wheelTimer = 0;
  let suppressWheelUntil = 0;

  function start(next: PinchSource) {
    if (source) return source === next;
    if (!canZoom()) return false;

    source = next;
    session = createSession();

    root.dataset.pinchActive = "true";

    onStart();
    root.dispatchEvent(new Event("calendar:pinch-start"));

    return true;
  }

  function finish(cancelled = false) {
    if (!source) return;

    if (cancelled) session?.cancel();
    else session?.finish();

    if (source !== "wheel") {
      suppressWheelUntil = performance.now() + WHEEL_END_MS;
    }

    session = null;
    source = null;
    wheelDistance = 0;
    window.clearTimeout(wheelTimer);

    delete root.dataset.pinchActive;

    root.dispatchEvent(new Event("calendar:pinch-end"));
  }

  function consume(event: Event) {
    if (event.cancelable) event.preventDefault();
    event.stopPropagation();
  }

  function handleDown(event: PointerEvent) {
    if (event.pointerType !== "touch" || !canZoom()) return;

    pointers.set(event.pointerId, {
      x: event.clientX,
      y: event.clientY,
    });

    if (pointers.size === 2) {
      const [first, second] = [...pointers.values()];

      startDistance = getPointerDistance(first, second);

      if (startDistance > 0) start("touch");
    }
  }

  function handleMove(event: PointerEvent) {
    if (!pointers.has(event.pointerId)) return;

    pointers.set(event.pointerId, {
      x: event.clientX,
      y: event.clientY,
    });

    if (source !== "touch" || pointers.size !== 2) return;

    consume(event);

    if (!canZoom()) {
      finish(true);
      return;
    }

    const [first, second] = [...pointers.values()];

    session?.update(getPointerDistance(first, second) / startDistance, {
      x: (first.x + second.x) / 2,
      y: (first.y + second.y) / 2,
    });
  }

  function handleEnd(event: PointerEvent) {
    pointers.delete(event.pointerId);

    if (source === "touch" && pointers.size < 2) {
      finish(event.type === "pointercancel");
    }
  }

  function handleNativeStart(event: Event) {
    if (start("native") || source) consume(event);
  }

  function handleNativeChange(event: NativeGestureEvent) {
    if (!source) return;

    consume(event);

    if (source !== "native") return;

    if (!canZoom()) {
      finish(true);
      return;
    }

    const bounds = root.getBoundingClientRect();

    session?.update(event.scale ?? 1, {
      x: event.clientX ?? bounds.left + bounds.width / 2,
      y: event.clientY ?? bounds.top + bounds.height / 2,
    });
  }

  function handleNativeEnd(event: Event) {
    if (source) consume(event);
    if (source === "native") finish();
  }

  function handleWheel(event: WheelEvent) {
    if (!event.ctrlKey || event.metaKey || event.altKey) return;

    if (source && source !== "wheel") {
      consume(event);
      return;
    }

    if (performance.now() < suppressWheelUntil) {
      if (canZoom()) consume(event);
      return;
    }

    if (!canZoom() || !start("wheel")) return;

    consume(event);

    wheelDistance += normalizeWheelDelta(event.deltaY, event.deltaMode, root.clientHeight);

    session?.update(Math.exp(-wheelDistance * TIME_GRID_ZOOM.wheelSensitivity), {
      x: event.clientX,
      y: event.clientY,
    });

    window.clearTimeout(wheelTimer);
    wheelTimer = window.setTimeout(() => finish(), WHEEL_END_MS);
  }

  function holdTouch(event: TouchEvent) {
    if (source && event.touches.length > 1) consume(event);
  }

  function cancel() {
    pointers.clear();
    finish(true);
  }

  root.addEventListener("pointerdown", handleDown, { signal });
  window.addEventListener("pointermove", handleMove, {
    passive: false,
    signal,
  });

  window.addEventListener("pointerup", handleEnd, { signal });
  window.addEventListener("pointercancel", handleEnd, { signal });
  window.addEventListener("lostpointercapture", handleEnd, { signal });

  root.addEventListener("gesturestart", handleNativeStart, { signal });
  root.addEventListener("gesturechange", handleNativeChange, { signal });
  root.addEventListener("gestureend", handleNativeEnd, { signal });

  root.addEventListener("wheel", handleWheel, {
    passive: false,
    signal,
  });

  root.addEventListener("touchstart", holdTouch, {
    passive: false,
    signal,
  });

  root.addEventListener("touchmove", holdTouch, {
    passive: false,
    signal,
  });

  window.addEventListener("blur", cancel, { signal });
  document.addEventListener("visibilitychange", cancel, { signal });

  return () => {
    cancel();
    controller.abort();
  };
}
