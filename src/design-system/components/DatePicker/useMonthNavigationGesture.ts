import { useEffect, useLayoutEffect, useRef } from "react";
import type { RefObject } from "react";

const SWIPE_THRESHOLD = 40;
const WHEEL_THRESHOLD = 48;
const WHEEL_IDLE_MS = 240;

interface MonthGesture {
  id: number;
  startX: number;
  startY: number;
  horizontal: boolean;
  swiped: boolean;
}

export function useMonthNavigationGesture<T extends HTMLElement>(
  ref: RefObject<T | null>,
  onStep: (direction: -1 | 1) => void,
) {
  const onStepRef = useRef(onStep);

  useLayoutEffect(() => {
    onStepRef.current = onStep;
  }, [onStep]);

  useEffect(() => {
    const rootElement = ref.current;
    if (!rootElement) return;
    const rootWidth = rootElement.clientWidth;

    let pointer: MonthGesture | null = null;
    let wheelDistance = 0;
    let wheelDirection: -1 | 0 | 1 = 0;
    let wheelTimer = 0;
    let suppressClick = false;

    function down(event: PointerEvent) {
      if (event.pointerType === "mouse" || event.button !== 0 || !event.isPrimary) return;
      pointer = {
        id: event.pointerId,
        startX: event.clientX,
        startY: event.clientY,
        horizontal: false,
        swiped: false,
      };
    }

    function move(event: PointerEvent) {
      if (!pointer || pointer.id !== event.pointerId) return;
      const dx = event.clientX - pointer.startX;
      const dy = event.clientY - pointer.startY;

      if (!pointer.horizontal && Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy) * 1.2) {
        pointer.horizontal = true;
      }

      if (pointer.horizontal) {
        event.preventDefault();
        event.stopPropagation();
      }
    }

    function up(event: PointerEvent) {
      if (!pointer || pointer.id !== event.pointerId) return;
      const dx = event.clientX - pointer.startX;
      pointer.swiped = pointer.horizontal && Math.abs(dx) >= SWIPE_THRESHOLD;

      if (pointer.swiped) {
        event.preventDefault();
        event.stopPropagation();
        onStepRef.current(dx < 0 ? 1 : -1);
        suppressClick = true;
      }

      pointer = null;
    }

    function wheel(event: WheelEvent) {
      if (event.ctrlKey || event.metaKey || event.altKey || event.defaultPrevented) return;
      const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? rootWidth : 1;
      const x = event.shiftKey && event.deltaX === 0 ? event.deltaY : event.deltaX;
      const y = event.shiftKey ? 0 : event.deltaY;

      if (Math.abs(x) <= Math.abs(y) * 1.2) return;
      event.preventDefault();
      event.stopPropagation();
      wheelDistance += x * unit;

      if (!wheelDirection && Math.abs(wheelDistance) >= WHEEL_THRESHOLD) {
        wheelDirection = wheelDistance < 0 ? 1 : -1;
        onStepRef.current(wheelDirection);
      }

      window.clearTimeout(wheelTimer);
      wheelTimer = window.setTimeout(() => {
        wheelDistance = 0;
        wheelDirection = 0;
      }, WHEEL_IDLE_MS);
    }

    function click(event: MouseEvent) {
      if (!suppressClick) return;
      suppressClick = false;
      event.preventDefault();
      event.stopPropagation();
    }

    function cancel() {
      pointer = null;
      suppressClick = false;
    }

    rootElement.addEventListener("pointerdown", down);
    rootElement.addEventListener("pointermove", move, { passive: false });
    rootElement.addEventListener("pointerup", up);
    rootElement.addEventListener("pointercancel", cancel);
    rootElement.addEventListener("lostpointercapture", cancel);
    rootElement.addEventListener("wheel", wheel, { passive: false });
    rootElement.addEventListener("click", click, true);
    window.addEventListener("blur", cancel);

    return () => {
      rootElement.removeEventListener("pointerdown", down);
      rootElement.removeEventListener("pointermove", move);
      rootElement.removeEventListener("pointerup", up);
      rootElement.removeEventListener("pointercancel", cancel);
      rootElement.removeEventListener("lostpointercapture", cancel);
      rootElement.removeEventListener("wheel", wheel);
      rootElement.removeEventListener("click", click, true);
      window.removeEventListener("blur", cancel);
      window.clearTimeout(wheelTimer);
    };
  }, [ref]);
}
