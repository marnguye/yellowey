import { CalendarDays, Clock } from "lucide-react";

import { calendarDateToLocalDate, getDateKey, isSameDay } from "../../../../shared/calendarDate";
import { timeFormatter } from "../../../../shared/formatters";
import type { CalendarEvent } from "../../event.types";
import { addCalendarDays } from "../../utils/eventDate";
import { getEventStart } from "../../utils/eventRange";
import { EventPropertyRow } from "./EventPropertyRow";

const dateFormatter = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
});

export function EventDetailsTime({ event }: { event: CalendarEvent }) {
  const start = getEventStart(event);
  const end = event.allDay
    ? calendarDateToLocalDate(addCalendarDays(event.endsAt, -1))
    : new Date(event.endsAt);
  const sameDay = isSameDay(start, end);

  return (
    <EventPropertyRow
      icon={event.allDay ? CalendarDays : Clock}
      label={event.allDay ? "All day" : "Time"}
    >
      {!event.allDay && (
        <span className="w-full font-medium tabular-nums">
          <time dateTime={event.startsAt}>{timeFormatter.format(start)}</time>
          {" → "}
          <time dateTime={event.endsAt}>{timeFormatter.format(end)}</time>
        </span>
      )}
      <span className="text-secondary">
        {event.allDay && "All day, "}
        <time dateTime={getDateKey(start)}>{dateFormatter.format(start)}</time>
        {!sameDay && (
          <>
            {" – "}
            <time dateTime={getDateKey(end)}>{dateFormatter.format(end)}</time>
          </>
        )}
      </span>
    </EventPropertyRow>
  );
}
