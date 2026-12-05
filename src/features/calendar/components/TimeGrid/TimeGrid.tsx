import { useEffect, useMemo, useRef } from "react";
import type { CSSProperties, MouseEvent } from "react";

import type { CalendarEvent } from "../../../events/event.types";
import { AllDayRow } from "./AllDayRow";

import { useCurrentTime } from "../../hooks/useCurrentTime";

import { addDays, getDateKey, isSameDay, isWeekend } from "../../utils/calendarDate";
import { getDayCount, getVisibleDays } from "../../utils/calendarPeriod";
import type { TimeGridView } from "../../calendar.types";

import {
  getMinuteOfDay,
  HOUR_HEIGHT,
  layoutDayEvents,
  MINUTES_PER_DAY,
} from "../../utils/timeGridLayout";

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
  onEditEvent: (event: CalendarEvent, date: Date) => void;
  selectedEventId: string | null;
}

const HOURS = Array.from({ length: 24 }, (_, i) => i);

const weekdayFormatter = new Intl.DateTimeFormat("en", {
  weekday: "short",
});

const dateFormatter = new Intl.DateTimeFormat("en", {
  dateStyle: "full",
});

const timeFormatter = new Intl.DateTimeFormat("en-GB", {
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

function formatMinute(minute: number): string {
  return `${String(Math.floor(minute / 60)).padStart(2, "0")}:${String(minute % 60).padStart(2, "0")}`;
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
  onEditEvent,
  selectedEventId,
}: TimeGridProps) {
  const scrollRef = useRef<HTMLDivElement>(null);

  const now = useCurrentTime();

  const days = useMemo(() => getVisibleDays(anchorDate, view), [anchorDate, view]);
  const scrolledViewRef = useRef<TimeGridView | null>(null);

  const layouts = useMemo(() => days.map((date) => layoutDayEvents(date, events)), [days, events]);

  const nowMinute = getMinuteOfDay(now);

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

  function handleCreate(event: MouseEvent<HTMLDivElement>, date: Date) {
    const bounds = event.currentTarget.getBoundingClientRect();

    const offset = event.clientY - bounds.top;

    const minute = Math.max(0, Math.min(1439, Math.floor((offset / bounds.height) * 96) * 15));

    onCreateEvent(date, minute);
  }

  return (
    <section
      className="time-grid flex min-h-0 min-w-0 flex-1 flex-col bg-background"
      data-view={view}
      data-days={getDayCount(view)}
      style={{ "--time-grid-columns": getDayCount(view) } as CSSProperties}
      aria-label={
        view === "day" ? "Day calendar" : view === "week" ? "Week calendar" : `${view} day calendar`
      }
    >
      <div
        ref={scrollRef}
        className="time-grid__scroll relative min-h-0 min-w-0 flex-1 overflow-auto overscroll-contain"
      >
        <div className="time-grid__content min-h-full min-w-0">
          <div className="time-grid__header sticky top-0 z-[4] border-b border-border bg-background">
            <div className="time-grid__header-days">
              <div className="time-grid__corner" />

              {days.map((date) => (
                <button
                  key={getDateKey(date)}
                  type="button"
                  className="time-grid__day-header group flex min-h-[68px] flex-col items-center justify-center gap-1 border-0 bg-background p-2 text-primary cursor-pointer hover:bg-surface-hover compact:min-h-[52px] compact:gap-0 compact:p-0.5"
                  data-today={isSameDay(date, now)}
                  aria-pressed={isSameDay(date, selectedDate)}
                  aria-label={dateFormatter.format(date)}
                  onClick={() => onSelectDate(date)}
                >
                  <span className="time-grid__weekday text-xs text-secondary">
                    {weekdayFormatter.format(date)}
                  </span>

                  <span className="time-grid__date grid size-[30px] place-items-center rounded-control text-lg tabular-nums group-data-[today=true]:bg-accent-subtle group-aria-pressed:!bg-accent group-aria-pressed:font-semibold group-aria-pressed:text-accent-foreground">
                    {date.getDate()}
                  </span>
                </button>
              ))}
            </div>

            <AllDayRow
              days={days}
              events={events}
              selectedEventId={selectedEventId}
              onSelectEvent={onSelectEvent}
            />
          </div>

          <div className="time-grid__body">
            <div className="time-grid__hours" aria-hidden="true">
              {HOURS.map((hour) => (
                <div
                  className="time-grid__hour h-[var(--time-grid-hour-height)] px-2 pt-[3px] text-right text-xs tabular-nums text-secondary select-none"
                  key={hour}
                >
                  {String(hour).padStart(2, "0")}:00
                </div>
              ))}
            </div>

            {days.map((date, index) => (
              <div
                key={getDateKey(date)}
                className="time-grid__day data-[weekend=true]:bg-surface-muted"
                data-weekend={isWeekend(date)}
                data-selected={isSameDay(date, selectedDate)}
                data-gesture="slot"
                data-date={getDateKey(date)}
                onDoubleClick={(event) => handleCreate(event, date)}
              >
                {HOURS.map((hour) => (
                  <div key={hour} className="time-grid__slot" aria-hidden="true" />
                ))}

                {draft?.date === getDateKey(date) && (
                  <button
                    type="button"
                    className="time-grid__draft absolute inset-x-0.5 z-[2] overflow-hidden rounded-sm border border-transparent bg-accent px-1 text-left text-xs font-semibold text-accent-foreground cursor-pointer"
                    style={{
                      top: `${(draft.minute / MINUTES_PER_DAY) * 100}%`,
                      height: `${(60 / MINUTES_PER_DAY) * 100}%`,
                    }}
                    aria-label={`New event on ${dateFormatter.format(date)} at ${formatMinute(draft.minute)}`}
                    onClick={() => onCreateEvent(date, draft.minute)}
                  >
                    + {formatMinute(draft.minute)}
                  </button>
                )}

                <div className="time-grid__events">
                  {layouts[index].map((item) => {
                    const width = 100 / item.columnCount;
                    const dayStart = new Date(date);
                    dayStart.setHours(0, 0, 0, 0);
                    const dayEnd = addDays(dayStart, 1);
                    const actualStart = new Date(item.event.startsAt);
                    const actualEnd = new Date(item.event.endsAt);
                    const startLabel =
                      actualStart < dayStart ? "Continues" : timeFormatter.format(actualStart);
                    const endLabel =
                      actualEnd > dayEnd ? "Continues" : timeFormatter.format(actualEnd);

                    return (
                      <button
                        key={item.event.id}
                        data-event-id={item.event.id}
                        type="button"
                        className="time-grid__event absolute flex min-w-0 flex-col gap-0.5 overflow-hidden rounded-sm border border-transparent bg-accent-subtle bg-clip-padding px-1.5 py-1 text-left text-xs leading-tight text-primary pointer-events-auto cursor-pointer hover:bg-accent-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus data-[selected=true]:ring-2 data-[selected=true]:ring-focus"
                        data-selected={item.event.id === selectedEventId}
                        aria-pressed={item.event.id === selectedEventId}
                        aria-label={`${item.event.title}, ${startLabel} to ${endLabel}`}
                        style={{
                          top: `${(item.startMinute / MINUTES_PER_DAY) * 100}%`,

                          height: `${
                            ((item.endMinute - item.startMinute) / MINUTES_PER_DAY) * 100
                          }%`,

                          left: `${item.column * width}%`,

                          width: `${width}%`,
                        }}
                        title={item.event.title}
                        onClick={(event) => {
                          event.stopPropagation();
                          onSelectEvent(item.event, date);
                        }}
                        onDoubleClick={(event) => {
                          event.stopPropagation();
                          onEditEvent(item.event, date);
                        }}
                      >
                        <span className="time-grid__event-title shrink-0 overflow-hidden font-semibold text-ellipsis whitespace-nowrap">
                          {item.event.title}
                        </span>

                        <span className="time-grid__event-time overflow-hidden text-ellipsis whitespace-nowrap tabular-nums text-secondary">
                          {startLabel}
                          {" – "}
                          {endLabel}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {isSameDay(date, now) && (
                  <div
                    className="time-grid__now absolute left-0 right-0 z-[3] h-px bg-time-grid-now pointer-events-none"
                    aria-hidden="true"
                    style={{
                      top: `${(nowMinute / MINUTES_PER_DAY) * 100}%`,
                    }}
                  />
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
