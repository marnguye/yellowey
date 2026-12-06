import type { CalendarGesture } from "./calendarGestureSession";
import { getGestureVelocity } from "./calendarGestureSession";
import type { createCalendarPagerController } from "./calendarPagerController";
import type { createClickSuppressor } from "./calendarClickSuppressor";

interface ReleaseHandlers {
  onSwipe: (direction: -1 | 1) => void;
  onTap: (target: HTMLElement, clientY: number) => void;
  onLongPress: (target: HTMLElement, clientY: number, clientX: number) => void;
}

export function settleGesture(
  gesture: CalendarGesture,
  time: number,
  handlers: ReleaseHandlers,
  pager: ReturnType<typeof createCalendarPagerController>,
  clicks: ReturnType<typeof createClickSuppressor>,
) {
  const { target, position, phase, origin, pointerType } = gesture;

  if (phase === "swiping") {
    clicks.suppress();
    pager.release(position.x - origin.x, getGestureVelocity(gesture, time), handlers.onSwipe);
    return;
  }

  if (!target || pointerType === "mouse") {
    return;
  }

  if (phase === "armed") {
    clicks.suppress();
    handlers.onLongPress(target, position.y, position.x);
  } else if (target.dataset.gesture !== "event" && target.dataset.gesture !== "resize") {
    handlers.onTap(target, position.y);
  }
}
