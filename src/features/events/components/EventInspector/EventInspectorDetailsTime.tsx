import { CalendarDays, Clock } from "lucide-react";

import { calendarDateToLocalDate, getDateKey, isSameDay } from "../../../../shared/calendarDate";
import { timeFormatter } from "../../../../shared/formatters";
import type { CalendarEvent } from "../../event.types";
import { addCalendarDays } from "../../utils/eventDate";
import { getEventStart } from "../../utils/eventRange";
import { EventInspectorPropertyRow } from "./EventInspectorPropertyRow";

const dateFormatter = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
});

export function EventInspectorDetailsTime({ event }: { event: CalendarEvent }) {
  const start = getEventStart(event);
  const end = event.allDay
    ? calendarDateToLocalDate(addCalendarDays(event.endsAt, -1))
    : new Date(event.endsAt);
  const sameDay = isSameDay(start, end);

  if (event.allDay) {
    return (
      <EventInspectorPropertyRow icon={CalendarDays} label="All day">
        {dateFormatter.format(start)}
        {!sameDay && ` – ${dateFormatter.format(end)}`}
      </EventInspectorPropertyRow>
    );
  }

  return (
    <div className="flex flex-col">
      <EventInspectorPropertyRow icon={CalendarDays} label="Starts">
        <time dateTime={getDateKey(start)}>{dateFormatter.format(start)}</time>
        <time dateTime={event.startsAt}>{timeFormatter.format(start)}</time>
      </EventInspectorPropertyRow>

      <EventInspectorPropertyRow icon={Clock} label="Ends">
        {!sameDay && <time dateTime={getDateKey(end)}>{dateFormatter.format(end)}</time>}
        <time dateTime={event.endsAt}>{timeFormatter.format(end)}</time>
      </EventInspectorPropertyRow>
    </div>
  );
}
