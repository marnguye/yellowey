import { fullDateFormatter } from "../../../../shared/formatters";
import type { CalendarEvent } from "../../../events/event.types";
import { getEventsForDay } from "../../../events/utils/eventRange";
import { getDateKey } from "../../../../shared/calendarDate";

interface TimeGridAllDayRowProps {
  days: Date[];
  events: readonly CalendarEvent[];
  selectedEventId: string | null;
  onSelectEvent: (event: CalendarEvent, date: Date, edit?: boolean) => void;
}

export function TimeGridAllDayRow({
  days,
  events,
  selectedEventId,
  onSelectEvent,
}: TimeGridAllDayRowProps) {
  return (
    <div className="time-grid__all-day" aria-label="All-day events">
      <div aria-hidden="true" />
      {days.map((date) => (
        <div
          key={getDateKey(date)}
          className="time-grid__all-day-day"
          role="group"
          aria-label={`All-day events for ${fullDateFormatter.format(date)}`}
        >
          {getEventsForDay(events, date)
            .filter((event) => event.allDay)
            .map((event) => (
              <button
                key={event.id}
                data-event-id={event.id}
                data-gesture="event"
                data-date={getDateKey(date)}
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
