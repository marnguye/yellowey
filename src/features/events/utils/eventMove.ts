import { getDateKey } from "../../../shared/calendarDate";
import type { CalendarEvent, CreateEventInput, TimedEventInput } from "../event.types";

import { addCalendarDays, localDateTimeToIso } from "./eventDate";
import { formatTimeInput } from "./eventForm";

const MINUTE_MS = 60_000;
const MINUTES_PER_DAY = 1440;

export function toEventInput(event: CalendarEvent): CreateEventInput {
  const input: CreateEventInput & { id?: string } = { ...event };
  delete input.id;

  return input;
}

export function isSameEventContent(first: CreateEventInput, second: CreateEventInput): boolean {
  const instant = (input: CreateEventInput, value: string) =>
    input.allDay ? value : String(Date.parse(value));

  return (
    Boolean(first.allDay) === Boolean(second.allDay) &&
    first.title === second.title &&
    (first.location ?? "") === (second.location ?? "") &&
    (first.description ?? "") === (second.description ?? "") &&
    instant(first, first.startsAt) === instant(second, second.startsAt) &&
    instant(first, first.endsAt) === instant(second, second.endsAt)
  );
}

function boundaryToIso(date: string, minute: number): string {
  if (!Number.isInteger(minute) || minute < 0 || minute > MINUTES_PER_DAY) {
    throw new Error("Invalid target time.");
  }

  const day = addCalendarDays(date, Math.floor(minute / MINUTES_PER_DAY));
  const hours = String(Math.floor((minute % MINUTES_PER_DAY) / 60)).padStart(2, "0");
  const minutes = String(minute % 60).padStart(2, "0");

  return localDateTimeToIso(day, `${hours}:${minutes}`);
}

export function moveTimedEvent(
  event: CalendarEvent,
  targetDate: string,
  targetMinute: number,
): TimedEventInput {
  if (event.allDay) {
    throw new Error("Cannot move an all-day event in the time grid.");
  }

  if (targetMinute >= MINUTES_PER_DAY) {
    throw new Error("Invalid target time.");
  }

  const duration = Date.parse(event.endsAt) - Date.parse(event.startsAt);

  if (!Number.isFinite(duration) || duration <= 0) {
    throw new Error("Invalid event duration.");
  }

  const startsAt = boundaryToIso(targetDate, targetMinute);
  const endsAt = new Date(Date.parse(startsAt) + duration).toISOString();

  return { ...toEventInput(event), allDay: false, startsAt, endsAt };
}

export function moveEventByDays(event: CalendarEvent, days: number): CreateEventInput {
  if (!days) {
    return toEventInput(event);
  }

  if (event.allDay) {
    return {
      ...toEventInput(event),
      allDay: true,
      startsAt: addCalendarDays(event.startsAt, days),
      endsAt: addCalendarDays(event.endsAt, days),
    };
  }

  const start = new Date(event.startsAt);
  const date = addCalendarDays(getDateKey(start), days);
  const startsAt = localDateTimeToIso(date, formatTimeInput(start));
  const duration = Date.parse(event.endsAt) - start.getTime();
  const endsAt = new Date(Date.parse(startsAt) + duration).toISOString();

  return { ...toEventInput(event), allDay: false, startsAt, endsAt };
}

export function resizeTimedEvent(
  event: CalendarEvent,
  edge: "start" | "end",
  date: string,
  minute: number,
  minimumMinutes: number,
): TimedEventInput {
  if (event.allDay) {
    throw new Error("Cannot resize an all-day event in the time grid.");
  }

  const boundary = boundaryToIso(date, minute);
  const next = {
    ...toEventInput(event),
    allDay: false as const,
    startsAt: edge === "start" ? boundary : event.startsAt,
    endsAt: edge === "end" ? boundary : event.endsAt,
  };

  if (getEventDurationMinutes(next) < minimumMinutes) {
    throw new Error("An event cannot be that short.");
  }

  return next;
}

export function getEventDurationMinutes(event: TimedEventInput): number {
  return (Date.parse(event.endsAt) - Date.parse(event.startsAt)) / MINUTE_MS;
}
