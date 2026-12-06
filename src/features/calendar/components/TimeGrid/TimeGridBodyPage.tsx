import { useMemo } from "react";

import { useWeekStart } from "../../../../app/preferences/useWeekStart";
import { getDateKey, isSameDay } from "../../../../shared/calendarDate";
import type { CalendarEvent } from "../../../events/event.types";
import type { TimeGridView } from "../../calendar.types";
import type { CalendarSelection, TimedCalendarSelection } from "../../utils/calendarSelection";
import { getVisibleDays } from "../../utils/calendarPeriod";
import { layoutDayEvents } from "../../utils/timeGridLayout";
import type { TimeGridInteraction } from "./timeGrid.types";
import { TimeGridDayColumn } from "./TimeGridDayColumn";
import type { TimeGridRange } from "../../utils/timeGridGeometry";

interface TimeGridBodyPageProps extends TimeGridInteraction {
  anchor: Date;
  view: TimeGridView;
  now: Date;
  selectedDate: Date;
  events: readonly CalendarEvent[];
  slot: TimedCalendarSelection | null;
  selection: CalendarSelection | null;
  cursorMinute: number | null;
  selectedEventId: string | null;
  onCreateEvent: (date: Date, startMinute: number) => void;
  onSelectEvent: (event: CalendarEvent, date: Date, edit?: boolean) => void;
  range: TimeGridRange;
}

export function TimeGridBodyPage({
  anchor,
  view,
  now,
  selectedDate,
  events,
  ...columnProps
}: TimeGridBodyPageProps) {
  const weekStart = useWeekStart();
  const key = getDateKey(anchor);
  const days = useMemo(
    () => getVisibleDays(new Date(`${key}T00:00`), view, weekStart),
    [key, view, weekStart],
  );
  const layouts = useMemo(
    () => days.map((date) => layoutDayEvents(date, events, columnProps.range)),
    [days, events, columnProps.range],
  );

  return (
    <div className="time-grid__days">
      {days.map((date, index) => (
        <TimeGridDayColumn
          {...columnProps}
          key={getDateKey(date)}
          date={date}
          now={now}
          selected={isSameDay(date, selectedDate)}
          items={layouts[index]}
        />
      ))}
    </div>
  );
}
