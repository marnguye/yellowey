import type { CalendarEvent } from "../../../events/event.types";
import { getEventsForDay } from "../../../events/utils/eventRange";
import { formatDateInput } from "../../../events/utils/eventDate";

interface AllDayRowProps {
  days: Date[];
  events: readonly CalendarEvent[];
  selectedEventId: string | null;
  onSelectEvent: (event: CalendarEvent, date: Date, edit?: boolean) => void;
}

const weekdayFormatter = new Intl.DateTimeFormat("en", {
  weekday: "long",
  year: "numeric",
  month: "long",
  day: "numeric",
});

export function AllDayRow({ days, events, selectedEventId, onSelectEvent }: AllDayRowProps) {
  return (
    <div className="time-grid__all-day" aria-label="All-day events">
      <div className="time-grid__all-day-gutter" aria-hidden="true" />
      {days.map((date) => (
        <div
          key={formatDateInput(date)}
          className="time-grid__all-day-day"
          role="group"
          aria-label={`All-day events for ${weekdayFormatter.format(date)}`}
        >
          {getEventsForDay(events, date)
            .filter((event) => event.allDay)
            .map((event) => (
              <button
                key={event.id}
                data-event-id={event.id}
                type="button"
                className="time-grid__event time-grid__all-day-event rounded-sm border-0 bg-event-yellow px-1.5 py-1 text-left text-xs leading-tight text-event-yellow-text cursor-pointer hover:brightness-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus data-[selected=true]:ring-2 data-[selected=true]:ring-focus"
                data-selected={event.id === selectedEventId}
                aria-pressed={event.id === selectedEventId}
                aria-label={`All day ${event.title}`}
                onClick={(clickEvent) => {
                  clickEvent.stopPropagation();
                  onSelectEvent(event, date);
                }}
                onDoubleClick={(clickEvent) => {
                  clickEvent.stopPropagation();
                  onSelectEvent(event, date, true);
                }}
              >
                <span className="block overflow-hidden text-ellipsis whitespace-nowrap font-medium">
                  {event.title}
                </span>
              </button>
            ))}
        </div>
      ))}
    </div>
  );
}
