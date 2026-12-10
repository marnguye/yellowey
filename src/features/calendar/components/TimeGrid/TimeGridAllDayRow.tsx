import { useContext, useMemo } from "react";

import { CalendarColorContext } from "../../../calendars/calendarColorContext";
import { DEFAULT_CALENDAR_ID, getCalendarColorStyle } from "../../../calendars/calendarColor";

import { formatFullCalendarDate } from "../../../../shared/formatters";
import { useDateFormat } from "../../../../app/preferences/useDateFormat";
import type { CalendarEvent } from "../../../events/event.types";
import { getEventsForDay } from "../../../events/utils/eventRange";
import { getDateKey } from "../../../../shared/calendarDate";
import { useWeekStart } from "../../../../app/preferences/useWeekStart";
import type { CalendarSelection } from "../../utils/calendarSelection";
import { CalendarDraftChip } from "../CalendarDraft/CalendarDraftChip";
import { useCalendarDraft } from "../CalendarDraft/calendarDraftContext";
import { EventHint } from "../EventHint/EventHint";

interface TimeGridAllDayRowProps {
  days: Date[];
  events: readonly CalendarEvent[];
  selection: CalendarSelection | null;
  selectedEventId: string | null;
  onSelectEvent: (event: CalendarEvent, date: Date, edit?: boolean) => void;
}

export function TimeGridAllDayRow({
  days,
  events,
  selection,
  selectedEventId,
  onSelectEvent,
}: TimeGridAllDayRowProps) {
  const dateFormat = useDateFormat();
  const weekStart = useWeekStart();
  const active = useCalendarDraft(selection);
  const allDay = useMemo(
    () => days.map((date) => getEventsForDay(events, date).filter((event) => event.allDay)),
    [days, events],
  );
  const colors = useContext(CalendarColorContext);

  return (
    <div className="time-grid__all-day" aria-label="All-day events">
      {days.map((date, index) => (
        <div
          key={getDateKey(date)}
          className="time-grid__all-day-day"
          role="group"
          data-gesture="allday"
          data-date={getDateKey(date)}
          aria-label={`All-day events for ${formatFullCalendarDate(date, dateFormat)}`}
        >
          {active?.kind === "all-day" && (
            <CalendarDraftChip
              selection={active}
              date={getDateKey(date)}
              editing={!selection}
              rowStart={date.getDay() === weekStart}
            />
          )}
          {allDay[index].map((event) => (
            <button
              key={event.id}
              data-event-id={event.id}
              data-gesture="event"
              data-date={getDateKey(date)}
              data-draggable="true"
              type="button"
              className="time-grid__event time-grid__all-day-event ds-event relative cursor-pointer border-0 px-1.5 py-1 text-left text-xs leading-tight"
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
              style={getCalendarColorStyle(colors.get(event.calendarId ?? DEFAULT_CALENDAR_ID))}
            >
              <span className="block overflow-hidden text-ellipsis whitespace-nowrap font-medium">
                {event.title}
              </span>

              <EventHint eventId={event.id} date={getDateKey(date)} />
            </button>
          ))}
        </div>
      ))}
    </div>
  );
}
