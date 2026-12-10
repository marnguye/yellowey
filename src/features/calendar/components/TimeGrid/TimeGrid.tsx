import { useTimeFormat } from "../../../../app/preferences/useTimeFormat";
import { useWeekStart } from "../../../../app/preferences/useWeekStart";
import { useEffect, useLayoutEffect, useRef } from "react";
import type { CSSProperties } from "react";

import { isSameDay } from "../../../../shared/calendarDate";
import { formatClockMinute } from "../../../../shared/formatters";
import type { CalendarEvent } from "../../../events/event.types";
import type { TimeGridView } from "../../calendar.types";
import { useCurrentTime } from "../../hooks/useCurrentTime";
import type { CalendarSelection, TimedCalendarSelection } from "../../utils/calendarSelection";
import { getDayCount, getPeriodPages, getVisibleDays } from "../../utils/calendarPeriod";
import { getTimeGridHourHeight } from "../../utils/timeGridZoom";
import { getMinuteOfDay } from "../../utils/timeGridLayout";
import { CalendarPager } from "../CalendarPager/CalendarPager";
import { TimeGridBodyPage } from "./TimeGridBodyPage";
import type { TimeGridInteraction } from "./timeGrid.types";
import { TimeGridHeaderPage } from "./TimeGridHeaderPage";
import { TimeGridVisibleHours } from "./TimeGridVisibleHours";
import { useVisibleHours } from "../../../../app/preferences/useVisibleHours";

import "./TimeGrid.css";

interface TimeGridProps extends Partial<TimeGridInteraction> {
  view: TimeGridView;
  anchorDate?: Date;
  selectedDate: Date;
  slot?: TimedCalendarSelection | null;
  selection?: CalendarSelection | null;
  cursorMinute?: number | null;
  events: readonly CalendarEvent[];
  onSelectDate: (date: Date) => void;
  onCreateEvent: (date: Date, startMinute: number) => void;
  onSelectEvent: (event: CalendarEvent, date: Date, edit?: boolean) => void;
  onShowMore: (date: Date) => void;
  selectedEventId: string | null;
}

export function TimeGrid({
  view,
  selectedDate,
  anchorDate = selectedDate,
  slot = null,
  selection = null,
  cursorMinute = null,
  events,
  onSelectDate,
  onCreateEvent,
  onSelectEvent,
  onShowMore,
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
  const weekStart = useWeekStart();
  const timeFormat = useTimeFormat();
  const pages = getPeriodPages(selectedDate, anchorDate, view, weekStart);
  const periodKey = pages[1].key;

  const range = useVisibleHours();
  const previousStartHourRef = useRef(range.startHour);

  useEffect(() => {
    const container = scrollRef.current;
    const grid = container?.closest<HTMLElement>(".time-grid");

    if (!container || !grid) {
      return;
    }

    const hourHeight = getTimeGridHourHeight(grid);

    const previousStartHour = previousStartHourRef.current;
    previousStartHourRef.current = range.startHour;
    const gestureRoot = container.closest<HTMLElement>(".calendar-gestures");
    const savedScroll = Number(gestureRoot?.dataset.timeGridScrollTop);
    if (Number.isFinite(savedScroll)) {
      container.scrollTop = savedScroll;
      delete gestureRoot?.dataset.timeGridScrollTop;
    }

    if (scrolledViewRef.current !== null) {
      if (previousStartHour !== range.startHour) {
        container.scrollTop = Math.max(
          0,
          container.scrollTop + (previousStartHour - range.startHour) * hourHeight,
        );
      }

      scrolledViewRef.current = view;
      return () => {
        if (gestureRoot) gestureRoot.dataset.timeGridScrollTop = String(container.scrollTop);
      };
    }

    scrolledViewRef.current = view;

    const current = new Date();
    const visible = getVisibleDays(anchorDate, view, weekStart).some((date) =>
      isSameDay(date, current),
    );

    const hour = visible ? getMinuteOfDay(current) / 60 - 1 : 8;

    if (!Number.isFinite(savedScroll)) {
      container.scrollTop = hourHeight * Math.max(0, hour - range.startHour);
    }
    return () => {
      if (gestureRoot) gestureRoot.dataset.timeGridScrollTop = String(container.scrollTop);
    };
  }, [view, anchorDate, weekStart, range.startHour]);

  useLayoutEffect(() => {
    const height = headerRef.current?.offsetHeight ?? 0;
    const previous = headerHeightRef.current;
    headerHeightRef.current = height;

    if (scrollRef.current && previous && height !== previous) {
      scrollRef.current.scrollTop += height - previous;
    }
  }, [periodKey, events, view]);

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
            <CalendarPager pages={pages} className="time-grid__header-pager">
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
                  onShowMore={onShowMore}
                />
              )}
            </CalendarPager>
            <TimeGridVisibleHours anchorDate={anchorDate} view={view} events={events} />
          </div>

          <div className="time-grid__body">
            <div aria-hidden="true">
              {Array.from({ length: range.hourCount }, (_, index) => range.startHour + index).map(
                (hour) => (
                  <div
                    className="time-grid__hour h-[var(--time-grid-hour-height)] select-none px-2 pt-[3px] text-right text-xs tabular-nums text-secondary"
                    key={hour}
                  >
                    {formatClockMinute(hour * 60, timeFormat)}
                  </div>
                ),
              )}
            </div>

            <CalendarPager pages={pages} className="time-grid__body-pager">
              {(page) => (
                <TimeGridBodyPage
                  anchor={page.anchor}
                  view={view}
                  now={now}
                  selectedDate={page.selected}
                  events={events}
                  slot={slot}
                  selection={selection}
                  cursorMinute={cursorMinute}
                  selectedEventId={selectedEventId}
                  onCreateEvent={onCreateEvent}
                  onSelectEvent={onSelectEvent}
                  dragPreview={page.offset === 0 ? dragPreview : null}
                  draggingEventId={draggingEventId}
                  resizeEventId={resizeEventId}
                  range={range}
                />
              )}
            </CalendarPager>
          </div>
        </div>
      </div>
    </section>
  );
}
