import { calendarDateToLocalDate, getDateKey } from "../../../shared/calendarDate";
import type { CalendarEvent } from "../../events/event.types";
import { getCursorMinute } from "./calendarCursor";
import type { CalendarCursor } from "./calendarCursor";

function toMs(event: CalendarEvent, value: string): number {
  return event.allDay ? calendarDateToLocalDate(value).getTime() : Date.parse(value);
}

function compareEvents(first: CalendarEvent, second: CalendarEvent): number {
  return (
    toMs(first, first.startsAt) - toMs(second, second.startsAt) ||
    Number(Boolean(second.allDay)) - Number(Boolean(first.allDay)) ||
    toMs(first, first.endsAt) - toMs(second, second.endsAt) ||
    (first.id < second.id ? -1 : first.id > second.id ? 1 : 0)
  );
}

export function sortEvents(events: readonly CalendarEvent[]): CalendarEvent[] {
  return [...events].sort(compareEvents);
}

export function getEventCursor(event: CalendarEvent): CalendarCursor {
  if (event.allDay) {
    return { date: calendarDateToLocalDate(event.startsAt), minute: 540 };
  }

  const start = new Date(event.startsAt);

  return { date: calendarDateToLocalDate(getDateKey(start)), minute: getCursorMinute(start) };
}

export function getAdjacentEvent(
  order: readonly CalendarEvent[],
  currentId: string | null,
  direction: 1 | -1,
): CalendarEvent | null {
  if (order.length === 0) {
    return null;
  }

  const index = order.findIndex((event) => event.id === currentId);

  if (index === -1) {
    return direction === 1 ? order[0] : order[order.length - 1];
  }

  return order[(index + direction + order.length) % order.length];
}

export function getEventAtOrAfter(
  order: readonly CalendarEvent[],
  cursor: CalendarCursor,
): CalendarEvent | null {
  const day = new Date(cursor.date);
  day.setHours(0, 0, 0, 0);
  const point = new Date(day);
  point.setHours(0, cursor.minute, 0, 0);

  return (
    order.find(
      (event) => toMs(event, event.startsAt) >= (event.allDay ? day.getTime() : point.getTime()),
    ) ??
    order[order.length - 1] ??
    null
  );
}
