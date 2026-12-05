import { useEffect, useRef } from "react";
import type { RefObject } from "react";

const EDGE = 20;
const SLOP = 10;
const SWIPE_DISTANCE = 64;
const FLICK_VELOCITY = 0.4;
const FLICK_DISTANCE = 32;
export const LONG_PRESS_MS = 500;

const IGNORED = "input, textarea, select, [contenteditable], [data-swipe-ignore]";

export interface GestureHandlers {
  onSwipe: (direction: -1 | 1) => void;
  onTap: (target: HTMLElement, clientY: number) => void;
  onLongPress: (target: HTMLElement, clientY: number, clientX: number) => void;
}

interface Gesture {
  id: number;
  x: number;
  y: number;
  time: number;
  target: HTMLElement | null;
  axis: "pending" | "x";
  armed: boolean;
  timer: number;
}

function reducedMotion(): boolean {
  return window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
}

function suppressNextClick() {
  const stop = (event: Event) => {
    event.preventDefault();
    event.stopPropagation();
  };

  window.addEventListener("click", stop, { capture: true, once: true });
  window.setTimeout(() => window.removeEventListener("click", stop, { capture: true }), 350);
}

export function useCalendarGestures(ref: RefObject<HTMLElement | null>, handlers: GestureHandlers) {
  const handlersRef = useRef(handlers);

  useEffect(() => {
    handlersRef.current = handlers;
  });

  useEffect(() => {
    const element = ref.current;

    if (!element) {
      return;
    }

    let gesture: Gesture | null = null;
    const pointers = new Set<number>();

    function offset(x: number, animate: boolean) {
      element!.style.transition = animate && !reducedMotion() ? "translate 160ms ease-out" : "";
      element!.style.translate = x ? `${x}px` : "";
    }

    function cancel() {
      if (!gesture) {
        return;
      }

      window.clearTimeout(gesture.timer);
      gesture.target?.removeAttribute("data-armed");

      if (gesture.axis === "x") {
        offset(0, true);
      }

      gesture = null;
    }

    function handleDown(event: PointerEvent) {
      if (event.pointerType === "mouse") {
        return;
      }

      pointers.add(event.pointerId);

      const source = event.target instanceof Element ? event.target : null;

      if (
        pointers.size > 1 ||
        event.clientX < EDGE ||
        event.clientX > window.innerWidth - EDGE ||
        source?.closest(IGNORED)
      ) {
        cancel();
        return;
      }

      const target =
        source?.closest<HTMLElement>('[data-gesture="event"]') ??
        (source?.closest("button:not([data-gesture-pass])")
          ? null
          : (source?.closest<HTMLElement>("[data-gesture]") ?? null));

      gesture = {
        id: event.pointerId,
        x: event.clientX,
        y: event.clientY,
        time: event.timeStamp,
        target,
        axis: "pending",
        armed: false,
        timer: window.setTimeout(() => {
          if (gesture && gesture.target) {
            gesture.armed = true;
            gesture.target.setAttribute("data-armed", "true");
          }
        }, LONG_PRESS_MS),
      };
    }

    function handleMove(event: PointerEvent) {
      if (!gesture || event.pointerId !== gesture.id) {
        return;
      }

      const dx = event.clientX - gesture.x;
      const dy = event.clientY - gesture.y;

      if (gesture.axis === "pending") {
        if (Math.hypot(dx, dy) < SLOP) {
          return;
        }

        if (Math.abs(dx) <= Math.abs(dy) * 1.2) {
          cancel();
          return;
        }

        window.clearTimeout(gesture.timer);
        gesture.target?.removeAttribute("data-armed");
        gesture.armed = false;
        gesture.axis = "x";
      }

      offset(dx * 0.5, false);
    }

    function handleUp(event: PointerEvent) {
      pointers.delete(event.pointerId);

      if (!gesture || event.pointerId !== gesture.id) {
        return;
      }

      const { x, time, axis, armed, target, timer } = gesture;
      const dx = event.clientX - x;

      window.clearTimeout(timer);
      target?.removeAttribute("data-armed");
      gesture = null;

      if (axis === "x") {
        suppressNextClick();

        const distance = Math.min(SWIPE_DISTANCE, element!.clientWidth * 0.25 || SWIPE_DISTANCE);
        const velocity = Math.abs(dx) / Math.max(1, event.timeStamp - time);

        if (
          Math.abs(dx) >= distance ||
          (velocity >= FLICK_VELOCITY && Math.abs(dx) >= FLICK_DISTANCE)
        ) {
          const direction = dx < 0 ? 1 : -1;

          offset(0, false);
          handlersRef.current.onSwipe(direction);

          if (!reducedMotion()) {
            element!.animate?.(
              [{ translate: `${direction * 40}px`, opacity: 0.4 }, { translate: "0px" }],
              { duration: 160, easing: "ease-out" },
            );
          }
        } else {
          offset(0, true);
        }

        return;
      }

      if (!target) {
        return;
      }

      if (armed) {
        suppressNextClick();
        handlersRef.current.onLongPress(target, event.clientY, event.clientX);
      } else if (target.dataset.gesture !== "event") {
        handlersRef.current.onTap(target, event.clientY);
      }
    }

    function handleCancel(event: PointerEvent) {
      pointers.delete(event.pointerId);
      cancel();
    }

    element.addEventListener("pointerdown", handleDown);
    element.addEventListener("pointermove", handleMove);
    window.addEventListener("pointerup", handleUp);
    window.addEventListener("pointercancel", handleCancel);

    return () => {
      cancel();
      element.removeEventListener("pointerdown", handleDown);
      element.removeEventListener("pointermove", handleMove);
      window.removeEventListener("pointerup", handleUp);
      window.removeEventListener("pointercancel", handleCancel);
    };
  }, [ref]);
}
