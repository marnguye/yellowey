import { useEffect, useMemo, useRef } from "react";
import type { MouseEvent } from "react";

import type { CalendarEvent } from "../../../events/event.types";

import { useCurrentTime } from "../../hooks/useCurrentTime";

import { addDays, getDateKey, isSameDay, isWeekend, startOfWeek } from "../../utils/calendarDate";

import {
  getMinuteOfDay,
  HOUR_HEIGHT,
  layoutDayEvents,
  MINUTES_PER_DAY,
} from "../../utils/timeGridLayout";

import "./TimeGrid.css";

interface TimeGridProps {
  view: "day" | "week";
  selectedDate: Date;
  events: readonly CalendarEvent[];
  onSelectDate: (date: Date) => void;
  onCreateEvent: (date: Date) => void;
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

export function TimeGrid({
  view,
  selectedDate,
  events,
  onSelectDate,
  onCreateEvent,
}: TimeGridProps) {
  const scrollRef = useRef<HTMLDivElement>(null);

  const now = useCurrentTime();

  const days = useMemo(() => {
    if (view === "day") {
      return [selectedDate];
    }

    const start = startOfWeek(selectedDate);

    return Array.from({ length: 7 }, (_, index) => addDays(start, index));
  }, [selectedDate, view]);

  const layouts = useMemo(() => days.map((date) => layoutDayEvents(date, events)), [days, events]);

  const nowMinute = getMinuteOfDay(now);

  useEffect(() => {
    const container = scrollRef.current;

    if (container) {
      container.scrollTop = HOUR_HEIGHT * 8;
    }
  }, [view]);

  function handleCreate(event: MouseEvent<HTMLDivElement>, date: Date) {
    const bounds = event.currentTarget.getBoundingClientRect();

    const offset = event.clientY - bounds.top;

    const minute = Math.max(0, Math.min(1410, Math.floor((offset / bounds.height) * 96) * 15));

    const startsAt = new Date(date);

    startsAt.setHours(0, minute, 0, 0);

    onCreateEvent(startsAt);
  }

  return (
    <section
      className="time-grid flex min-h-0 min-w-0 flex-1 flex-col bg-background"
      data-view={view}
      aria-label={view === "day" ? "Day calendar" : "Week calendar"}
    >
      <div
        ref={scrollRef}
        className="time-grid__scroll min-h-0 flex-1 overflow-auto overscroll-contain"
      >
        <div className="time-grid__content min-w-0">
          <div className="time-grid__header sticky top-0 z-[4] border-b border-border bg-background">
            <div className="time-grid__corner border-r border-border" />

            {days.map((date) => (
              <button
                key={getDateKey(date)}
                type="button"
                className="time-grid__day-header group flex min-h-[68px] flex-col items-center justify-center gap-1 border-0 border-r border-border bg-background p-2 text-primary cursor-pointer hover:bg-surface-hover last:border-r-0 max-[768px]:min-h-[60px]"
                data-today={isSameDay(date, now)}
                aria-pressed={isSameDay(date, selectedDate)}
                aria-label={dateFormatter.format(date)}
                onClick={() => onSelectDate(date)}
              >
                <span className="time-grid__weekday text-xs text-secondary">
                  {weekdayFormatter.format(date)}
                </span>

                <span className="time-grid__date grid size-[30px] place-items-center rounded-control border border-transparent text-lg tabular-nums group-data-[today=true]:border-strong group-aria-pressed:!border-transparent group-aria-pressed:bg-accent group-aria-pressed:font-semibold group-aria-pressed:text-accent-foreground">
                  {date.getDate()}
                </span>
              </button>
            ))}
          </div>

          <div className="time-grid__body">
            <div className="time-grid__hours border-r border-border" aria-hidden="true">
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
                onDoubleClick={(event) => handleCreate(event, date)}
              >
                {HOURS.map((hour) => (
                  <div key={hour} className="time-grid__slot" aria-hidden="true" />
                ))}

                <div className="time-grid__events">
                  {layouts[index].map((item) => {
                    const width = 100 / item.columnCount;

                    return (
                      <div
                        key={item.event.id}
                        className="time-grid__event absolute flex min-w-0 flex-col gap-0.5 overflow-hidden rounded-sm border border-border bg-accent-subtle px-1.5 py-1 text-xs leading-tight text-primary pointer-events-auto cursor-default"
                        style={{
                          top: `${(item.startMinute / MINUTES_PER_DAY) * 100}%`,

                          height: `${
                            ((item.endMinute - item.startMinute) / MINUTES_PER_DAY) * 100
                          }%`,

                          left: `${item.column * width}%`,

                          width: `${width}%`,
                        }}
                        title={item.event.title}
                        onDoubleClick={(event) => event.stopPropagation()}
                      >
                        <span className="time-grid__event-title shrink-0 overflow-hidden font-semibold text-ellipsis whitespace-nowrap">
                          {item.event.title}
                        </span>

                        <span className="time-grid__event-time overflow-hidden text-ellipsis whitespace-nowrap tabular-nums text-secondary">
                          {timeFormatter.format(new Date(item.event.startsAt))}
                          {" – "}
                          {timeFormatter.format(new Date(item.event.endsAt))}
                        </span>
                      </div>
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
