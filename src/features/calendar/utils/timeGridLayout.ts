import type { CalendarEvent } from "../../events/event.types";

import { addDays } from "../../../shared/calendarDate";

import { MINUTES_PER_DAY } from "./timeGridConfig";
export { MINUTES_PER_DAY, HOUR_HEIGHT } from "./timeGridConfig";

interface EventSegment {
  event: CalendarEvent;
  startMinute: number;
  endMinute: number;
}

export interface PositionedEvent extends EventSegment {
  column: number;
  columnCount: number;
}

export function getMinuteOfDay(date: Date): number {
  return date.getHours() * 60 + date.getMinutes() + date.getSeconds() / 60;
}

function getEventSegments(date: Date, events: readonly CalendarEvent[]): EventSegment[] {
  const dayStart = new Date(date);
  dayStart.setHours(0, 0, 0, 0);

  const dayEnd = addDays(dayStart, 1);

  const segments: EventSegment[] = [];

  for (const event of events) {
    if (event.allDay) {
      continue;
    }

    const start = new Date(event.startsAt);
    const end = new Date(event.endsAt);

    if (
      !Number.isFinite(start.getTime()) ||
      !Number.isFinite(end.getTime()) ||
      end <= start ||
      end <= dayStart ||
      start >= dayEnd
    ) {
      continue;
    }

    const startMinute = start <= dayStart ? 0 : getMinuteOfDay(start);

    const endMinute = end >= dayEnd ? MINUTES_PER_DAY : getMinuteOfDay(end);

    if (endMinute <= startMinute) {
      continue;
    }

    segments.push({
      event,
      startMinute,
      endMinute,
    });
  }

  return segments.sort(
    (first, second) =>
      first.startMinute - second.startMinute ||
      second.endMinute - first.endMinute ||
      first.event.id.localeCompare(second.event.id),
  );
}

export function layoutDayEvents(date: Date, events: readonly CalendarEvent[]): PositionedEvent[] {
  const segments = getEventSegments(date, events);

  const result: PositionedEvent[] = [];

  let group: PositionedEvent[] = [];
  let columnEnds: number[] = [];
  let groupEnd = -1;

  function flushGroup() {
    const columnCount = columnEnds.length;

    for (const segment of group) {
      result.push({
        ...segment,
        columnCount,
      });
    }

    group = [];
    columnEnds = [];
    groupEnd = -1;
  }

  for (const segment of segments) {
    if (segment.startMinute >= groupEnd) {
      flushGroup();
    }

    let column = columnEnds.findIndex((end) => end <= segment.startMinute);

    if (column === -1) {
      column = columnEnds.length;
    }

    columnEnds[column] = segment.endMinute;

    groupEnd = Math.max(groupEnd, segment.endMinute);

    group.push({
      ...segment,
      column,
      columnCount: 0,
    });
  }

  flushGroup();

  return result;
}
