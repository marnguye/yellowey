import { useMemo, useRef } from "react";
import type { KeyboardEvent } from "react";

import type { CalendarEvent } from "../../../events/event.types";
import { indexEventsByDate } from "../../../events/utils/eventIndex";

import {
  addDays,
  getDateKey,
  getMonthGridDays,
  getToday,
  isSameDay,
  isSameMonth,
  isWeekend,
} from "../../utils/calendarDate";

import "./MonthView.css";

interface MonthViewProps {
  selectedDate: Date;
  events: readonly CalendarEvent[];
  onSelectDate: (date: Date) => void;
  onCreateEvent: (date: Date) => void;
}

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const;

const dateFormatter = new Intl.DateTimeFormat("en", {
  dateStyle: "full",
});

const timeFormatter = new Intl.DateTimeFormat("en-GB", {
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

const MAX_VISIBLE_EVENTS = 3;

export function MonthView({ selectedDate, events, onSelectDate, onCreateEvent }: MonthViewProps) {
  const gridRef = useRef<HTMLDivElement>(null);

  const today = getToday();
  const days = getMonthGridDays(selectedDate);
  const weeks = days.length / 7;

  const eventsByDate = useMemo(() => indexEventsByDate(events), [events]);

  function handleDayKeyDown(event: KeyboardEvent<HTMLButtonElement>, date: Date) {
    if (event.metaKey || event.ctrlKey || event.altKey) {
      return;
    }

    let offset: number;

    switch (event.key) {
      case "ArrowLeft":
        offset = -1;
        break;

      case "ArrowRight":
        offset = 1;
        break;

      case "ArrowUp":
        offset = -7;
        break;

      case "ArrowDown":
        offset = 7;
        break;

      default:
        return;
    }

    event.preventDefault();

    onSelectDate(addDays(date, offset));

    requestAnimationFrame(() => {
      gridRef.current
        ?.querySelector<HTMLButtonElement>('[data-selected="true"]')
        ?.focus({ preventScroll: true });
    });
  }

  return (
    <section
      className="month-view flex min-h-0 min-w-0 w-full flex-1 flex-col overflow-hidden bg-background"
      aria-label="Month calendar"
    >
      <div
        className="grid shrink-0 grid-cols-7 border-b border-border text-xs font-medium text-secondary select-none"
        aria-hidden="true"
      >
        {WEEKDAYS.map((day) => (
          <span className="px-3 py-2 text-center max-[768px]:px-0" key={day}>
            {day}
          </span>
        ))}
      </div>

      <div
        ref={gridRef}
        className="month-view__grid grid min-h-0 min-w-0 flex-1 grid-cols-7 overflow-y-auto"
        data-weeks={weeks}
        role="group"
        aria-label="Calendar days"
      >
        {days.map((date) => {
          const key = getDateKey(date);
          const dayEvents = eventsByDate.get(key) ?? [];

          const selected = isSameDay(date, selectedDate);

          const currentDay = isSameDay(date, today);
          const outside = !isSameMonth(date, selectedDate);

          const visibleEvents = dayEvents.slice(0, MAX_VISIBLE_EVENTS);

          const remainingEvents = dayEvents.length - visibleEvents.length;

          return (
            <button
              key={key}
              type="button"
              className="month-view__day group relative flex min-h-0 min-w-0 flex-col items-stretch gap-1 overflow-hidden border-0 border-b border-r border-border bg-background p-2 text-left text-primary cursor-pointer data-[weekend=true]:bg-surface-muted data-[outside=true]:text-tertiary focus-visible:z-10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus max-[768px]:p-1"
              data-selected={selected}
              data-today={currentDay}
              data-outside={outside}
              data-weekend={isWeekend(date)}
              aria-label={`${dateFormatter.format(date)}, ` + `${dayEvents.length} events`}
              aria-pressed={selected}
              aria-current={currentDay ? "date" : undefined}
              tabIndex={selected ? 0 : -1}
              onClick={() => onSelectDate(date)}
              onDoubleClick={() => onCreateEvent(date)}
              onKeyDown={(event) => handleDayKeyDown(event, date)}
            >
              <span className="flex min-h-6 items-center max-[768px]:justify-center">
                <span className="month-view__day-number inline-flex size-[26px] items-center justify-center rounded-control border border-transparent text-sm tabular-nums group-data-[today=true]:border-strong group-data-[today=true]:font-semibold group-aria-pressed:!border-transparent group-aria-pressed:bg-accent group-aria-pressed:font-semibold group-aria-pressed:text-accent-foreground">
                  {date.getDate()}
                </span>
              </span>

              <span className="flex min-w-0 flex-col gap-[3px] overflow-hidden">
                {visibleEvents.map((event) => (
                  <span
                    key={event.id}
                    className="flex min-w-0 items-center gap-[5px] overflow-hidden rounded-sm bg-event-yellow px-[5px] py-[3px] text-xs leading-tight text-event-yellow-text max-[768px]:p-[3px]"
                    title={event.title}
                  >
                    <span className="shrink-0 tabular-nums max-[768px]:hidden">
                      {timeFormatter.format(new Date(event.startsAt))}
                    </span>

                    <span className="min-w-0 overflow-hidden text-ellipsis whitespace-nowrap font-medium">
                      {event.title}
                    </span>
                  </span>
                ))}

                {remainingEvents > 0 && (
                  <span className="overflow-hidden whitespace-nowrap px-[5px] text-xs text-secondary max-[768px]:px-0 max-[768px]:text-[0.6875rem]">
                    +{remainingEvents} more
                  </span>
                )}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
