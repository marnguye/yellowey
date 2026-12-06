import { useMemo } from "react";
import type { KeyboardEvent } from "react";

import { useWeekStart } from "../../../../app/preferences/useWeekStart";
import { getDateKey, getMonthGridDays } from "../../../../shared/calendarDate";
import type { CalendarEvent } from "../../../events/event.types";
import type { CalendarSelection } from "../../utils/calendarSelection";
import { getEventsForDay } from "../../../events/utils/eventRange";
import { MonthViewDay } from "./MonthViewDay";

interface MonthViewPageProps {
  selectedDate: Date;
  events: readonly CalendarEvent[];
  selectedEventId: string | null;
  selection: CalendarSelection | null;
  cursorEnabled: boolean;
  onSelectDate: (date: Date) => void;
  onCreateEvent: (date: Date) => void;
  onSelectEvent: (event: CalendarEvent, date: Date, edit?: boolean) => void;
  onShowMore: () => void;
  onKeyDown: (event: KeyboardEvent<HTMLButtonElement>, date: Date) => void;
}

export function MonthViewPage({ selectedDate, events, ...dayProps }: MonthViewPageProps) {
  const weekStart = useWeekStart();
  const month = getDateKey(selectedDate).slice(0, 7);
  const days = useMemo(
    () =>
      getMonthGridDays(new Date(`${month}-01T00:00`), weekStart).map((date) => ({
        date,
        events: getEventsForDay(events, date),
      })),
    [events, month, weekStart],
  );

  return (
    <div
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
        />
      ))}
    </div>
  );
}
