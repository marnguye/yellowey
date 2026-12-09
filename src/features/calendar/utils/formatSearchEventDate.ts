import type { DateFormat } from "../../../shared/dateFormat";
import { formatCalendarDate, formatLocalDate } from "../../../shared/dateFormat";
import { isSameDay } from "../../../shared/calendarDate";
import type { TimeFormat } from "../../../shared/formatters";
import { formatEventRange } from "../components/Timeline/timelineFormat";
import { addCalendarDays, isIsoTimestamp } from "../../events/utils/eventDate";
import type { CalendarEvent } from "../../events/event.types";

export function formatSearchEventDate(
  event: CalendarEvent,
  dateFormat: DateFormat,
  timeFormat: TimeFormat,
): string {
  try {
    if (event.allDay) {
      if (event.startsAt >= event.endsAt) return "Date unavailable";
      const lastDate = addCalendarDays(event.endsAt, -1);
      const start = formatCalendarDate(event.startsAt, dateFormat);
      const range =
        lastDate === event.startsAt
          ? start
          : `${start} – ${formatCalendarDate(lastDate, dateFormat)}`;

      return `${range} · All day`;
    }

    if (!isIsoTimestamp(event.startsAt) || !isIsoTimestamp(event.endsAt)) {
      return "Date unavailable";
    }
    if (Date.parse(event.endsAt) <= Date.parse(event.startsAt)) return "Date unavailable";

    const range = formatEventRange(event, timeFormat, dateFormat);
    const start = new Date(event.startsAt);
    const end = new Date(event.endsAt);

    return isSameDay(start, end) ? `${formatLocalDate(start, dateFormat)} · ${range}` : range;
  } catch {
    return "Date unavailable";
  }
}
