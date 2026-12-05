import { useEffect, useMemo, useRef } from "react";
import type { CSSProperties } from "react";

import { getDateKey, isSameDay } from "../../../../shared/calendarDate";
import { formatMinute } from "../../../../shared/formatters";
import type { CalendarEvent } from "../../../events/event.types";
import type { TimeGridView } from "../../calendar.types";
import { useCurrentTime } from "../../hooks/useCurrentTime";
import { getDayCount, getVisibleDays } from "../../utils/calendarPeriod";
import { getMinuteOfDay, HOUR_HEIGHT, layoutDayEvents } from "../../utils/timeGridLayout";
import { TimeGridAllDayRow } from "./TimeGridAllDayRow";
import { TimeGridDayColumn } from "./TimeGridDayColumn";
import { TimeGridHeader } from "./TimeGridHeader";
import "./TimeGrid.css";

interface TimeGridProps {
  view: TimeGridView;
  anchorDate?: Date;
  selectedDate: Date;
  draft?: { date: string; minute: number } | null;
  events: readonly CalendarEvent[];
  onSelectDate: (date: Date) => void;
  onCreateEvent: (date: Date, startMinute: number) => void;
  onSelectEvent: (event: CalendarEvent, date: Date, edit?: boolean) => void;
  selectedEventId: string | null;
}

export function TimeGrid({
  view,
  selectedDate,
  anchorDate = selectedDate,
  draft = null,
  events,
  onSelectDate,
  onCreateEvent,
  onSelectEvent,
  selectedEventId,
}: TimeGridProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const scrolledViewRef = useRef<TimeGridView | null>(null);
  const now = useCurrentTime();
  const days = useMemo(() => getVisibleDays(anchorDate, view), [anchorDate, view]);
  const layouts = useMemo(() => days.map((date) => layoutDayEvents(date, events)), [days, events]);

  useEffect(() => {
    const container = scrollRef.current;

    if (!container || scrolledViewRef.current === view) {
      return;
    }

    scrolledViewRef.current = view;

    const current = new Date();
    const hour = days.some((date) => isSameDay(date, current))
      ? Math.max(0, getMinuteOfDay(current) / 60 - 1)
      : 8;

    container.scrollTop = HOUR_HEIGHT * hour;
  }, [view, days]);

  return (
    <section
      className="time-grid flex min-h-0 min-w-0 flex-1 flex-col bg-background"
      data-view={view}
      data-days={getDayCount(view)}
      style={{ "--time-grid-columns": getDayCount(view) } as CSSProperties}
      aria-label={
        typeof view === "number"
          ? `${view} day calendar`
          : `${view === "day" ? "Day" : "Week"} calendar`
      }
    >
      <div
        ref={scrollRef}
        className="time-grid__scroll relative min-h-0 min-w-0 flex-1 overflow-auto overscroll-contain"
      >
        <div className="time-grid__content min-h-full min-w-0">
          <div className="time-grid__header sticky top-0 z-[4] bg-background">
            <TimeGridHeader
              days={days}
              now={now}
              selectedDate={selectedDate}
              onSelectDate={onSelectDate}
            />
            <TimeGridAllDayRow
              days={days}
              events={events}
              selectedEventId={selectedEventId}
              onSelectEvent={onSelectEvent}
            />
          </div>

          <div className="time-grid__body">
            <div aria-hidden="true">
              {Array.from({ length: 24 }, (_, hour) => (
                <div
                  className="time-grid__hour h-[var(--time-grid-hour-height)] select-none px-2 pt-[3px] text-right text-xs tabular-nums text-secondary"
                  key={hour}
                >
                  {formatMinute(hour * 60)}
                </div>
              ))}
            </div>

            {days.map((date, index) => (
              <TimeGridDayColumn
                key={getDateKey(date)}
                date={date}
                now={now}
                selected={isSameDay(date, selectedDate)}
                items={layouts[index]}
                draftMinute={draft?.date === getDateKey(date) ? draft.minute : null}
                selectedEventId={selectedEventId}
                onCreateEvent={onCreateEvent}
                onSelectEvent={onSelectEvent}
              />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
