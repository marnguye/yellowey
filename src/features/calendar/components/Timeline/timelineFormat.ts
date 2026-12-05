import {
  addDays,
  calendarDateToLocalDate,
  getToday,
  isSameDay,
} from "../../../../shared/calendarDate";
import { timeFormatter } from "../../../../shared/formatters";
import type { CalendarEvent } from "../../../events/event.types";
import { addCalendarDays } from "../../../events/utils/eventDate";

const dayFormatter = new Intl.DateTimeFormat("en", {
  weekday: "long",
  month: "short",
  day: "numeric",
});

const dateFormatter = new Intl.DateTimeFormat("en", {
  month: "short",
  day: "numeric",
});

export function formatTimelineDay(date: Date, today = getToday()): string {
  if (isSameDay(date, today)) {
    return `Today, ${dateFormatter.format(date)}`;
  }

  if (isSameDay(date, addDays(today, 1))) {
    return `Tomorrow, ${dateFormatter.format(date)}`;
  }

  return dayFormatter.format(date);
}

export function formatEventRange(event: CalendarEvent): string {
  if (event.allDay) {
    const lastDate = addCalendarDays(event.endsAt, -1);

    if (event.startsAt === lastDate) {
      return "All day";
    }

    const start = calendarDateToLocalDate(event.startsAt);
    const end = calendarDateToLocalDate(lastDate);

    return `All day · ${dateFormatter.format(start)} – ${dateFormatter.format(end)}`;
  }

  const start = new Date(event.startsAt);
  const end = new Date(event.endsAt);

  if (isSameDay(start, end)) {
    return `${timeFormatter.format(start)} – ${timeFormatter.format(end)}`;
  }

  return `${dateFormatter.format(start)} ${timeFormatter.format(start)} – ${dateFormatter.format(end)} ${timeFormatter.format(end)}`;
}
