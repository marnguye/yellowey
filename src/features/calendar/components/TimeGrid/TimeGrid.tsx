import { useEffect, useLayoutEffect, useRef } from "react";
import type { CSSProperties } from "react";

import { isSameDay } from "../../../../shared/calendarDate";
import { formatMinute } from "../../../../shared/formatters";
import type { CalendarEvent } from "../../../events/event.types";
import type { TimeGridView } from "../../calendar.types";
import { useCurrentTime } from "../../hooks/useCurrentTime";
import type { CalendarSelection, TimedCalendarSelection } from "../../utils/calendarSelection";
import { getDayCount, getPeriodPages, getVisibleDays } from "../../utils/calendarPeriod";
import { HOUR_HEIGHT } from "../../utils/timeGridConfig";
import { getMinuteOfDay } from "../../utils/timeGridLayout";
import { CalendarPager } from "../CalendarPager/CalendarPager";
import { TimeGridBodyPage } from "./TimeGridBodyPage";
import type { TimeGridInteraction } from "./timeGrid.types";
import { TimeGridHeaderPage } from "./TimeGridHeaderPage";

import "./TimeGrid.css";

interface TimeGridProps extends Partial<TimeGridInteraction> {
  view: TimeGridView;
  anchorDate?: Date;
  selectedDate: Date;
  slot?: TimedCalendarSelection | null;
  selection?: CalendarSelection | null;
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
  slot = null,
  selection = null,
  events,
  onSelectDate,
  onCreateEvent,
  onSelectEvent,
  selectedEventId,
  dragPreview = null,
  draggingEventId = null,
  resizeEventId = null,
}: TimeGridProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const headerRef = useRef<HTMLDivElement>(null);
  const scrolledViewRef = useRef<TimeGridView | null>(null);
  const headerHeightRef = useRef(0);

  const now = useCurrentTime();
  const pages = getPeriodPages(selectedDate, anchorDate, view);
  const periodKey = pages[1].key;

  useEffect(() => {
    const container = scrollRef.current;

    if (!container || scrolledViewRef.current === view) {
      return;
    }

    scrolledViewRef.current = view;

    const current = new Date();
    const visible = getVisibleDays(anchorDate, view).some((date) => isSameDay(date, current));
    const hour = visible ? Math.max(0, getMinuteOfDay(current) / 60 - 1) : 8;

    container.scrollTop = HOUR_HEIGHT * hour;
  }, [view, anchorDate]);

  useLayoutEffect(() => {
    const height = headerRef.current?.offsetHeight ?? 0;
    const previous = headerHeightRef.current;
    headerHeightRef.current = height;

    if (scrollRef.current && previous && height !== previous) {
      scrollRef.current.scrollTop += height - previous;
    }
  }, [periodKey, events]);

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
        className="time-grid__scroll relative min-h-0 min-w-0 flex-1 overflow-y-auto overflow-x-hidden overscroll-contain"
      >
        <div className="time-grid__content min-h-full min-w-0">
          <div ref={headerRef} className="time-grid__header sticky top-0 z-[4] bg-background">
            <div />
            <CalendarPager pages={pages}>
              {(page) => (
                <TimeGridHeaderPage
                  anchor={page.anchor}
                  view={view}
                  now={now}
                  selectedDate={page.selected}
                  events={events}
                  selection={selection}
                  selectedEventId={selectedEventId}
                  onSelectDate={onSelectDate}
                  onSelectEvent={onSelectEvent}
                />
              )}
            </CalendarPager>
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

            <CalendarPager pages={pages}>
              {(page) => (
                <TimeGridBodyPage
                  anchor={page.anchor}
                  view={view}
                  now={now}
                  selectedDate={page.selected}
                  events={events}
                  slot={slot}
                  selection={selection}
                  selectedEventId={selectedEventId}
                  onCreateEvent={onCreateEvent}
                  onSelectEvent={onSelectEvent}
                  dragPreview={page.offset === 0 ? dragPreview : null}
                  draggingEventId={draggingEventId}
                  resizeEventId={resizeEventId}
                />
              )}
            </CalendarPager>
          </div>
        </div>
      </div>
    </section>
  );
}
