import { useMemo } from "react";
import type { KeyboardEvent } from "react";

import { useWeekStart } from "../../../../app/preferences/useWeekStart";
import { getDateKey } from "../../../../shared/calendarDate";
import type { CalendarEvent } from "../../../events/event.types";
import type { CalendarSelection } from "../../utils/calendarSelection";
import { getEventsForDay } from "../../../events/utils/eventRange";
import { useCalendarDraft } from "../CalendarDraft/calendarDraftContext";
import { MonthViewDay } from "./MonthViewDay";
import { MonthViewDraft } from "./MonthViewDraft";
import { getMonthWeekLayout } from "../../utils/monthWeekLayout";
import { MonthViewWeekEvents } from "./MonthViewWeekEvents";
import { getIsoWeek } from "../../../../shared/isoWeek";
import { addDays } from "../../../../shared/calendarDate";
import { getMonthDays } from "../../../../shared/calendarDate";
import { usePreferences } from "../../../../app/preferences/PreferencesProvider";

interface MonthViewPageProps {
  selectedDate: Date;
  anchorDate: Date;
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

export function MonthViewPage({
  selectedDate,
  anchorDate,
  events,
  ...dayProps
}: MonthViewPageProps) {
  const weekStart = useWeekStart();
  const { showWeekNumbers } = usePreferences().preferences;
  const active = useCalendarDraft(dayProps.selection);
  const draft = active?.kind === "all-day" ? active : null;
  const month = getDateKey(anchorDate).slice(0, 7);

  const weeks = useMemo(() => {
    const days = getMonthDays(new Date(`${month}-01T00:00`), weekStart).map((date) => ({
      date,
      events: getEventsForDay(events, date),
    }));

    return Array.from({ length: days.length / 7 }, (_, index) =>
      days.slice(index * 7, index * 7 + 7),
    );
  }, [events, month, weekStart]);

  return (
    <div
      className="month-view__grid grid min-h-0 min-w-0 flex-1 overflow-y-auto"
      data-weeks={weeks.length}
      role="group"
      aria-label="Calendar days"
    >
      {weeks.map((week) => {
        const layout = getMonthWeekLayout(week, draft);
        const isoWeek = getIsoWeek(addDays(week[0].date, weekStart === 0 ? 1 : 0));

        return (
          <div key={getDateKey(week[0].date)} className="month-view__week">
            {week.map((day, index) => (
              <MonthViewDay
                {...dayProps}
                key={getDateKey(day.date)}
                date={day.date}
                events={day.events}
                hiddenCount={layout.hiddenCounts[index]}
                selectedDate={selectedDate}
                displayMonth={anchorDate}
                style={{ gridColumn: index + 1 }}
                weekNumber={showWeekNumbers && index === 0 ? isoWeek.week : undefined}
              />
            ))}

            <MonthViewWeekEvents
              days={week.map((day) => day.date)}
              events={layout.events}
              selectedEventId={dayProps.selectedEventId}
              onSelectEvent={dayProps.onSelectEvent}
            />

            {active?.kind === "all-day" && (
              <div className="month-view__draft-layer">
                <MonthViewDraft
                  days={week.map((day) => day.date)}
                  selection={active}
                  editing={!dayProps.selection}
                  lane={layout.draftLane ?? 0}
                />
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
