import type { CalendarDragSession, CalendarPointerPosition } from "./calendarGesture.types";
import { CALENDAR_GESTURE as config, GESTURE_IGNORED_SELECTOR } from "./calendarGestureConfig";
import { addCalendarDays, calendarDaysBetween } from "../../events/utils/eventDate";

export function isReservedStart(source: Element, event: PointerEvent): boolean {
  const atEdge =
    event.pointerType !== "mouse" &&
    (event.clientX < config.edge || event.clientX > window.innerWidth - config.edge);

  return atEdge || source.closest(GESTURE_IGNORED_SELECTOR) !== null;
}

export function getGestureTarget(source: Element): HTMLElement | null {
  if (source.closest(GESTURE_IGNORED_SELECTOR)) {
    return null;
  }

  const handle = source.closest<HTMLElement>('[data-gesture="resize"], [data-gesture="event"]');

  if (handle) {
    return handle;
  }

  if (source.closest("button:not([data-gesture-pass])")) {
    return null;
  }

  return source.closest<HTMLElement>("[data-gesture]");
}

export function getManipulation(
  target: HTMLElement | null,
  origin: CalendarPointerPosition,
): CalendarDragSession | null {
  const { gesture, draggable, eventId = "", date, edge } = target?.dataset ?? {};

  if (!date) {
    return null;
  }

  const rangeStart = target?.dataset.rangeStart;
  const rangeEnd = target?.dataset.rangeEnd;
  const bounds = target?.getBoundingClientRect();
  const dayCount = rangeStart && rangeEnd ? calendarDaysBetween(rangeStart, rangeEnd) + 1 : 0;
  const column =
    bounds && dayCount > 1
      ? Math.max(
          0,
          Math.min(dayCount - 1, Math.floor(((origin.x - bounds.left) / bounds.width) * dayCount)),
        )
      : 0;
  const sourceDate = rangeStart && dayCount > 1 ? addCalendarDays(rangeStart, column) : date;
  const session = { eventId, sourceDate, origin, position: origin };

  if (gesture === "resize") {
    return { ...session, kind: edge === "start" ? "resize-start" : "resize-end" };
  }

  if (gesture === "event") {
    return draggable === "true" ? { ...session, kind: "move" } : null;
  }

  return gesture === "slot" || gesture === "day" || gesture === "allday"
    ? { ...session, kind: "create" }
    : null;
}
