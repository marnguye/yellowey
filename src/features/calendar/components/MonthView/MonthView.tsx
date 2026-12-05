import { useMemo, useRef } from "react";
import type { KeyboardEvent } from "react";

import { getDateKey, getMonthGridDays } from "../../../../shared/calendarDate";
import { getDateForKey } from "../../../../shared/dateKeys";
import { WEEKDAYS } from "../../../../shared/weekdays";
import type { CalendarEvent } from "../../../events/event.types";
import { getEventsForDay } from "../../../events/utils/eventRange";
import { MonthViewDay } from "./MonthViewDay";
import "./MonthView.css";

interface MonthViewProps {
  selectedDate: Date;
  events: readonly CalendarEvent[];
  selectedEventId: string | null;
  onSelectDate: (date: Date) => void;
  onCreateEvent: (date: Date) => void;
  onSelectEvent: (event: CalendarEvent, date: Date, edit?: boolean) => void;
  onShowMore: () => void;
}

export function MonthView({ selectedDate, events, onSelectDate, ...dayProps }: MonthViewProps) {
  const gridRef = useRef<HTMLDivElement>(null);
  const days = useMemo(
    () =>
      getMonthGridDays(selectedDate).map((date) => ({
        date,
        events: getEventsForDay(events, date),
      })),
    [events, selectedDate],
  );

  function handleKeyDown(event: KeyboardEvent<HTMLButtonElement>, date: Date) {
    if (event.metaKey || event.ctrlKey || event.altKey) {
      return;
    }

    const target = getDateForKey(date, event.key, event.shiftKey);

    if (!target) {
      return;
    }

    event.preventDefault();
    onSelectDate(target);

    requestAnimationFrame(() => {
      gridRef.current
        ?.querySelector<HTMLButtonElement>('[data-focus-fallback][aria-pressed="true"]')
        ?.focus({ preventScroll: true });
    });
  }

  return (
    <section
      className="month-view flex min-h-0 min-w-0 w-full flex-1 flex-col overflow-hidden bg-background"
      aria-label="Month calendar"
    >
      <div
        className="grid shrink-0 select-none grid-cols-7 py-1 text-center text-xs font-medium text-secondary"
        aria-hidden="true"
      >
        {WEEKDAYS.map((day) => (
          <span key={day.long}>{day.short}</span>
        ))}
      </div>

      <div
        ref={gridRef}
        className="month-view__grid grid min-h-0 min-w-0 flex-1 grid-cols-7 overflow-y-auto"
        data-weeks={days.length / 7}
        role="group"
        aria-label="Calendar days"
      >
        {days.map((day) => (
          <MonthViewDay
            {...dayProps}
            key={getDateKey(day.date)}
            date={day.date}
            events={day.events}
            selectedDate={selectedDate}
            onSelectDate={onSelectDate}
            onKeyDown={handleKeyDown}
          />
        ))}
      </div>
    </section>
  );
}
