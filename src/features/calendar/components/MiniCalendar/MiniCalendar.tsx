import { useLayoutEffect, useRef } from "react";
import type { KeyboardEvent } from "react";

import { ChevronLeft, ChevronRight } from "lucide-react";

import { IconButton } from "../../../../design-system/components";

import { getDateForKey } from "../../../../shared/dateKeys";
import { fullDateFormatter } from "../../../../shared/formatters";
import { WEEKDAYS } from "../../../../shared/weekdays";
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
  onPreviousMonth: () => void;
  onNextMonth: () => void;
}

const monthFormatter = new Intl.DateTimeFormat("en", {
  month: "long",
  year: "numeric",
});

export function MiniCalendar({
  selectedDate,
  onSelectDate,
  onPreviousMonth,
  onNextMonth,
}: MiniCalendarProps) {
  const gridRef = useRef<HTMLDivElement>(null);
  const keyboardMoveRef = useRef(false);

  const today = getToday();
  const days = getMonthDays(selectedDate);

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

    const target = getDateForKey(date, event.key, event.shiftKey);

    if (!target) {
      return;
    }

    event.preventDefault();
    keyboardMoveRef.current = true;
    onSelectDate(target);
  }

  return (
    <section className="select-none px-3 py-1" aria-label="Mini calendar">
      <div className="mb-2 flex items-center justify-between gap-1">
        <h2 className="m-0 pl-1 text-sm font-medium tracking-tight text-primary">
          {monthFormatter.format(selectedDate)}
        </h2>

        <div className="flex items-center gap-0.5">
          <IconButton
            icon={ChevronLeft}
            size="compact"
            aria-label="Previous month"
            onClick={onPreviousMonth}
          />

          <IconButton
            icon={ChevronRight}
            size="compact"
            aria-label="Next month"
            onClick={onNextMonth}
          />
        </div>
      </div>

      <div
        className="mb-1 grid grid-cols-7 gap-0.5 text-center text-xs text-secondary"
        aria-hidden="true"
      >
        {WEEKDAYS.map((day) => (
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
              aria-label={fullDateFormatter.format(date)}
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
