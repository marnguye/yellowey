import { useMemo } from "react";

import { useWeekStart } from "../../../../app/preferences/useWeekStart";
import { getDateKey } from "../../../../shared/calendarDate";
import type { CalendarEvent } from "../../../events/event.types";
import type { TimeGridView } from "../../calendar.types";
import type { CalendarSelection } from "../../utils/calendarSelection";
import { getVisibleDays } from "../../utils/calendarPeriod";
import { TimeGridAllDayRow } from "./TimeGridAllDayRow";
import { TimeGridHeader } from "./TimeGridHeader";

interface TimeGridHeaderPageProps {
  anchor: Date;
  view: TimeGridView;
  now: Date;
  selectedDate: Date;
  events: readonly CalendarEvent[];
  selection: CalendarSelection | null;
  selectedEventId: string | null;
  onSelectDate: (date: Date) => void;
  onSelectEvent: (event: CalendarEvent, date: Date, edit?: boolean) => void;
  onShowMore: (date: Date) => void;
}

export function TimeGridHeaderPage({
  anchor,
  view,
  now,
  selectedDate,
  events,
  selection,
  selectedEventId,
  onSelectDate,
  onSelectEvent,
  onShowMore,
}: TimeGridHeaderPageProps) {
  const weekStart = useWeekStart();
  const key = getDateKey(anchor);
  const days = useMemo(
    () => getVisibleDays(new Date(`${key}T00:00`), view, weekStart),
    [key, view, weekStart],
  );

  return (
    <>
      <TimeGridHeader
        days={days}
        now={now}
        selectedDate={selectedDate}
        onSelectDate={onSelectDate}
      />
      <TimeGridAllDayRow
        days={days}
        events={events}
        selection={selection}
        selectedEventId={selectedEventId}
        onSelectEvent={onSelectEvent}
        onShowMore={onShowMore}
      />
    </>
  );
}
