import { useMemo, useRef } from "react";
import type { KeyboardEvent } from "react";

import type { CalendarEvent } from "../../../events/event.types";
import { getEventsForDay } from "../../../events/utils/eventRange";
import { formatDateInput } from "../../../events/utils/eventDate";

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
  onSelectEvent: (event: CalendarEvent, date: Date, edit?: boolean) => void;
  onChangeView: (view: "day") => void;
  onShowSchedule?: () => void;
  selectedEventId: string | null;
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

export function MonthView({
  selectedDate,
  events,
  onSelectDate,
  onCreateEvent,
  onSelectEvent,
  onChangeView,
  onShowSchedule,
  selectedEventId,
}: MonthViewProps) {
  const gridRef = useRef<HTMLDivElement>(null);

  const today = getToday();
  const days = getMonthGridDays(selectedDate);
  const weeks = days.length / 7;

  const eventsByDate = useMemo(() => {
    const result = new Map<string, CalendarEvent[]>();

    for (const date of getMonthGridDays(selectedDate)) {
      result.set(getDateKey(date), getEventsForDay(events, date));
    }

    return result;
  }, [events, selectedDate]);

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
        className="grid shrink-0 grid-cols-7 text-xs font-medium text-secondary select-none"
        aria-hidden="true"
      >
        {WEEKDAYS.map((day) => (
          <span className="px-3 py-2 text-center compact:px-0 compact:py-1" key={day}>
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
            <div
              key={key}
              className="month-view__day relative flex min-h-0 min-w-0 flex-col items-stretch gap-1 overflow-hidden border-b border-r border-border bg-background p-2 text-primary data-[weekend=true]:bg-surface-muted data-[outside=true]:text-tertiary compact:gap-0.5 compact:border-r-0 compact:p-0.5"
              data-selected={selected}
              data-today={currentDay}
              data-outside={outside}
              data-weekend={isWeekend(date)}
              data-gesture="day"
              data-date={key}
              onDoubleClick={() => onCreateEvent(date)}
            >
              <button
                type="button"
                className="month-view__date-button group flex min-h-6 shrink-0 items-center border-0 bg-transparent p-0 text-left text-primary cursor-pointer focus-visible:z-10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus compact:justify-center"
                aria-label={`${dateFormatter.format(date)}, ${dayEvents.length} events`}
                aria-pressed={selected}
                aria-current={currentDay ? "date" : undefined}
                data-today={currentDay}
                data-outside={outside}
                data-gesture-pass
                tabIndex={selected ? 0 : -1}
                onClick={() => onSelectDate(date)}
                onDoubleClick={(event) => {
                  event.stopPropagation();
                  onCreateEvent(date);
                }}
                onKeyDown={(event) => handleDayKeyDown(event, date)}
              >
                <span className="month-view__day-number inline-flex size-[26px] items-center justify-center rounded-control text-sm tabular-nums group-data-[outside=true]:text-tertiary group-data-[today=true]:bg-accent-subtle group-data-[today=true]:font-semibold group-aria-pressed:!bg-accent group-aria-pressed:font-semibold group-aria-pressed:text-accent-foreground">
                  {date.getDate()}
                </span>
              </button>

              <div className="flex min-w-0 flex-col gap-[3px] overflow-hidden">
                {visibleEvents.map((event) => (
                  <button
                    key={event.id}
                    data-event-id={event.id}
                    type="button"
                    className="month-view__event flex min-w-0 items-center gap-[5px] overflow-hidden rounded-sm border-0 bg-event-yellow px-[5px] py-[3px] text-left text-xs leading-tight text-event-yellow-text cursor-pointer hover:brightness-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus data-[selected=true]:ring-2 data-[selected=true]:ring-focus compact:gap-0 compact:px-0.5 compact:py-px compact:text-[0.625rem]"
                    data-selected={event.id === selectedEventId}
                    aria-pressed={event.id === selectedEventId}
                    title={event.title}
                    aria-label={`${(event.allDay ? event.startsAt : formatDateInput(new Date(event.startsAt))) < key ? "Continues, " : ""}${event.allDay ? "All day" : timeFormatter.format(new Date(event.startsAt))} ${event.title}`}
                    onClick={(eventClick) => {
                      eventClick.stopPropagation();
                      onSelectEvent(event, date);
                    }}
                    onDoubleClick={(eventClick) => {
                      eventClick.stopPropagation();
                      onSelectEvent(event, date, true);
                    }}
                  >
                    {(event.allDay ? event.startsAt : formatDateInput(new Date(event.startsAt))) <
                      key && (
                      <span className="shrink-0 compact:hidden" aria-hidden="true">
                        ↳
                      </span>
                    )}
                    {!event.allDay && formatDateInput(new Date(event.startsAt)) === key && (
                      <span className="shrink-0 tabular-nums compact:hidden">
                        {timeFormatter.format(new Date(event.startsAt))}
                      </span>
                    )}

                    <span className="min-w-0 overflow-hidden text-ellipsis whitespace-nowrap font-medium compact:text-clip">
                      {event.title}
                    </span>
                  </button>
                ))}

                {remainingEvents > 0 && (
                  <button
                    type="button"
                    className="min-h-6 self-start border-0 bg-transparent px-[5px] text-left text-xs text-secondary cursor-pointer hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus compact:px-0 compact:text-[0.6875rem]"
                    aria-label={`${remainingEvents} more events on ${dateFormatter.format(date)}`}
                    onDoubleClick={(event) => event.stopPropagation()}
                    onClick={() => {
                      onSelectDate(date);

                      if (onShowSchedule) {
                        onShowSchedule();
                      } else {
                        onChangeView("day");
                      }
                    }}
                  >
                    +{remainingEvents} more
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
