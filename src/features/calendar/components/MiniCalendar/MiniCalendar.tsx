import { useLayoutEffect, useRef } from "react";
import type { KeyboardEvent } from "react";

import "./MiniCalendar.css";
import { getDateForKey } from "../../../../shared/dateKeys";
import { formatFullCalendarDate } from "../../../../shared/formatters";
import { useDateFormat } from "../../../../app/preferences/useDateFormat";
import { useWeekStart } from "../../../../app/preferences/useWeekStart";
import { getWeekdays } from "../../../../shared/weekdays";
import {
  getDateKey,
  getMonthDays,
  getToday,
  isSameDay,
  isSameMonth,
} from "../../../../shared/calendarDate";

interface MiniCalendarProps {
  selectedDate: Date;
  onSelectDate: (date: Date) => void;
}

export function MiniCalendar({ selectedDate, onSelectDate }: MiniCalendarProps) {
  const gridRef = useRef<HTMLDivElement>(null);
  const keyboardMoveRef = useRef(false);

  const weekStart = useWeekStart();
  const dateFormat = useDateFormat();
  const today = getToday();
  const days = getMonthDays(selectedDate, weekStart);

  useLayoutEffect(() => {
    if (!keyboardMoveRef.current) {
      return;
    }

    keyboardMoveRef.current = false;
    gridRef.current
      ?.querySelector<HTMLButtonElement>('[tabindex="0"]')
      ?.focus({ preventScroll: true });
  }, [selectedDate]);

  function handleDayKeyDown(event: KeyboardEvent<HTMLButtonElement>, date: Date) {
    if (event.altKey || event.ctrlKey || event.metaKey || event.nativeEvent.isComposing) {
      return;
    }

    const target = getDateForKey(date, event.key, event.shiftKey, weekStart);

    if (!target) {
      return;
    }

    event.preventDefault();
    keyboardMoveRef.current = true;
    onSelectDate(target);
  }

  return (
    <section className="select-none px-3 py-1" aria-label="Mini calendar">
      <div
        className="mb-1 grid grid-cols-7 gap-0.5 text-center text-xs text-secondary"
        aria-hidden="true"
      >
        {getWeekdays(weekStart).map((day) => (
          <span key={day.long} className="grid h-6 place-items-center" title={day.long}>
            {day.short.slice(0, 1)}
          </span>
        ))}
      </div>

      <div
        ref={gridRef}
        className="grid grid-cols-7 gap-0.5"
        role="group"
        aria-label="Choose a date"
      >
        {days.map((date) => {
          const selected = isSameDay(date, selectedDate);
          const currentDay = isSameDay(date, today);
          const outside = !isSameMonth(date, selectedDate);

          return (
            <button
              key={getDateKey(date)}
              type="button"
              className="relative grid aspect-square w-full min-w-0 cursor-pointer place-items-center rounded-control border-0 bg-transparent p-0 text-sm tabular-nums text-primary hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-secondary data-[outside=true]:text-tertiary data-[today=true]:bg-accent-subtle data-[today=true]:font-semibold aria-pressed:!bg-accent aria-pressed:font-semibold aria-pressed:text-accent-foreground"
              data-outside={outside}
              data-today={currentDay}
              aria-pressed={selected}
              aria-current={currentDay ? "date" : undefined}
              aria-label={formatFullCalendarDate(date, dateFormat)}
              tabIndex={selected ? 0 : -1}
              onClick={() => onSelectDate(date)}
              onKeyDown={(event) => handleDayKeyDown(event, date)}
            >
              {date.getDate()}
            </button>
          );
        })}
      </div>
    </section>
  );
}
