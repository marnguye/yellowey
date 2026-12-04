import { useLayoutEffect, useRef } from "react";
import type { KeyboardEvent } from "react";

import { ChevronLeft, ChevronRight } from "lucide-react";

import { IconButton } from "../../../../design-system/components";

import { addDays, getMonthDays, getToday, isSameDay, isSameMonth } from "../../utils/calendarDate";

interface MiniCalendarProps {
  selectedDate: Date;
  onSelectDate: (date: Date) => void;
  onPreviousMonth: () => void;
  onNextMonth: () => void;
}

const WEEKDAYS = [
  ["M", "Monday"],
  ["T", "Tuesday"],
  ["W", "Wednesday"],
  ["T", "Thursday"],
  ["F", "Friday"],
  ["S", "Saturday"],
  ["S", "Sunday"],
] as const;

const monthFormatter = new Intl.DateTimeFormat("en", {
  month: "long",
  year: "numeric",
});

const dateFormatter = new Intl.DateTimeFormat("en", {
  dateStyle: "full",
});

export function MiniCalendar({
  selectedDate,
  onSelectDate,
  onPreviousMonth,
  onNextMonth,
}: MiniCalendarProps) {
  const gridRef = useRef<HTMLDivElement>(null);

  const today = getToday();
  const days = getMonthDays(selectedDate);

  useLayoutEffect(() => {
    const grid = gridRef.current;

    if (!grid?.contains(document.activeElement)) {
      return;
    }

    grid.querySelector<HTMLButtonElement>('[tabindex="0"]')?.focus({ preventScroll: true });
  }, [selectedDate]);

  function handleDayKeyDown(event: KeyboardEvent<HTMLButtonElement>, date: Date) {
    if (event.altKey || event.ctrlKey || event.metaKey) {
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
  }

  return (
    <section className="select-none p-3" aria-label="Mini calendar">
      <div className="mb-2 flex items-center justify-between gap-1">
        <h2 className="m-0 pl-1 text-sm font-semibold tracking-[-0.01em]">
          {monthFormatter.format(selectedDate)}
        </h2>

        <div className="flex items-center">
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
        className="mb-1 grid grid-cols-7 gap-0.5 text-center text-xs text-tertiary"
        aria-hidden="true"
      >
        {WEEKDAYS.map(([short, full]) => (
          <span className="grid h-6 place-items-center" key={full} title={full}>
            {short}
          </span>
        ))}
      </div>

      <div
        ref={gridRef}
        className="grid grid-cols-7 gap-0.5"
        role="group"
        aria-label="Choose a date"
      >
        {days.map((date, index) => {
          const selected = isSameDay(date, selectedDate);
          const currentDay = isSameDay(date, today);
          const outside = !isSameMonth(date, selectedDate);

          return (
            <button
              key={index}
              type="button"
              className="relative grid aspect-square w-full min-w-0 place-items-center rounded-control border border-transparent bg-transparent p-0 text-sm tabular-nums text-primary cursor-pointer hover:bg-surface-hover focus-visible:z-10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus data-[outside=true]:text-tertiary data-[today=true]:border-strong data-[today=true]:font-semibold aria-pressed:border-transparent aria-pressed:bg-accent aria-pressed:font-semibold aria-pressed:text-accent-foreground"
              data-outside={outside}
              data-today={currentDay}
              aria-pressed={selected}
              aria-current={currentDay ? "date" : undefined}
              aria-label={dateFormatter.format(date)}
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
