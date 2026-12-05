import * as Popover from "@radix-ui/react-popover";
import { ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";
import { useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { KeyboardEvent } from "react";

import {
  addDays,
  addMonths,
  calendarDateToLocalDate,
  endOfMonth,
  getDateKey,
  getMonthGridDays,
  getToday,
  isCalendarDate,
  isSameDay,
  isSameMonth,
  startOfMonth,
  startOfWeek,
} from "../../shared/calendarDate";

export interface DatePickerProps {
  value: string;
  onChange: (value: string) => void;
  label: string;
  disabled?: boolean;
  minDate?: string;
  maxDate?: string;
  invalid?: boolean;
  errorMessage?: string;
  locale?: string;
  className?: string;
  displayValue?: string;
}

const WEEKDAYS = Array.from({ length: 7 }, (_, index) => {
  const date = new Date(2024, 0, 1 + index);

  return {
    short: new Intl.DateTimeFormat("en", { weekday: "short" }).format(date),
    full: new Intl.DateTimeFormat("en", { weekday: "long" }).format(date),
  };
});

function dateFromValue(value: string): Date | null {
  return isCalendarDate(value) ? calendarDateToLocalDate(value) : null;
}

function monthDate(year: number, month: number): Date {
  return calendarDateToLocalDate(
    `${String(year).padStart(4, "0")}-${String(month + 1).padStart(2, "0")}-01`,
  );
}

function isWithinRange(date: Date, minDate?: string, maxDate?: string): boolean {
  const key = getDateKey(date);

  return (!minDate || key >= minDate) && (!maxDate || key <= maxDate);
}

function clampDate(date: Date, minDate?: string, maxDate?: string): Date {
  const key = getDateKey(date);

  if (minDate && key < minDate) {
    return calendarDateToLocalDate(minDate);
  }

  if (maxDate && key > maxDate) {
    return calendarDateToLocalDate(maxDate);
  }

  return date;
}

function monthIsDisabled(month: Date, minDate?: string, maxDate?: string): boolean {
  const first = getDateKey(startOfMonth(month));
  const last = getDateKey(endOfMonth(month));

  return Boolean((maxDate && first > maxDate) || (minDate && last < minDate));
}

export function DatePicker({
  value,
  onChange,
  label,
  disabled = false,
  minDate,
  maxDate,
  invalid = false,
  errorMessage,
  locale = "en-GB",
  className,
  displayValue,
}: DatePickerProps) {
  const selectedDate = dateFromValue(value);
  const initialDate = selectedDate ?? getToday();
  const monthHeadingId = useId();
  const valueDescriptionId = `${monthHeadingId}-value`;
  const [open, setOpen] = useState(false);
  const [viewDate, setViewDate] = useState(initialDate);
  const [focusedDate, setFocusedDate] = useState(initialDate);
  const gridRef = useRef<HTMLDivElement>(null);
  const focusGridDateRef = useRef(false);
  const dateFormatter = useMemo(
    () => new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", year: "numeric" }),
    [locale],
  );
  const fullDateFormatter = useMemo(
    () => new Intl.DateTimeFormat(locale, { dateStyle: "full" }),
    [locale],
  );
  const monthFormatter = useMemo(
    () => new Intl.DateTimeFormat(locale, { month: "long" }),
    [locale],
  );
  const monthYearFormatter = useMemo(
    () => new Intl.DateTimeFormat(locale, { month: "long", year: "numeric" }),
    [locale],
  );
  const days = getMonthGridDays(viewDate);
  const rows = Array.from({ length: days.length / 7 }, (_, index) =>
    days.slice(index * 7, index * 7 + 7),
  );
  const minYear = dateFromValue(minDate ?? "")?.getFullYear();
  const maxYear = dateFromValue(maxDate ?? "")?.getFullYear();
  const yearStart = Math.max(0, viewDate.getFullYear() - 200);
  const yearEnd = Math.min(9999, viewDate.getFullYear() + 200);
  const yearOptions = new Set(
    Array.from({ length: yearEnd - yearStart + 1 }, (_, index) => yearStart + index),
  );

  if (minYear !== undefined) {
    yearOptions.add(minYear);
  }

  if (maxYear !== undefined) {
    yearOptions.add(maxYear);
  }

  const years = [...yearOptions].sort((first, second) => first - second);
  const validMinDate = minDate && isCalendarDate(minDate) ? minDate : undefined;
  const validMaxDate = maxDate && isCalendarDate(maxDate) ? maxDate : undefined;

  useLayoutEffect(() => {
    if (!open || !focusGridDateRef.current) {
      return;
    }

    focusGridDateRef.current = false;
    gridRef.current
      ?.querySelector<HTMLButtonElement>(`[data-date="${getDateKey(focusedDate)}"]:not(:disabled)`)
      ?.focus({ preventScroll: true });
  }, [focusedDate, open, viewDate]);

  function changeOpen(nextOpen: boolean) {
    setOpen(nextOpen);

    if (nextOpen) {
      const date = selectedDate ?? getToday();

      setViewDate(date);
      setFocusedDate(date);
      focusGridDateRef.current = true;
    }
  }

  function focusDate(date: Date) {
    const nextDate = clampDate(date, validMinDate, validMaxDate);

    setViewDate(nextDate);
    setFocusedDate(nextDate);
    focusGridDateRef.current = true;
  }

  function changeMonth(month: Date) {
    if (monthIsDisabled(month, validMinDate, validMaxDate)) {
      return;
    }

    const next = monthDate(month.getFullYear(), month.getMonth());
    next.setDate(Math.min(focusedDate.getDate(), endOfMonth(month).getDate()));
    focusDate(next);
  }

  function selectDate(date: Date) {
    if (!isWithinRange(date, validMinDate, validMaxDate)) {
      return;
    }

    onChange(getDateKey(date));
    setOpen(false);
  }

  function handleDayKeyDown(event: KeyboardEvent<HTMLButtonElement>, date: Date) {
    if (event.nativeEvent.isComposing || event.altKey || event.ctrlKey || event.metaKey) {
      return;
    }

    let target: Date;

    switch (event.key) {
      case "ArrowLeft":
        target = addDays(date, -1);
        break;
      case "ArrowRight":
        target = addDays(date, 1);
        break;
      case "ArrowUp":
        target = addDays(date, -7);
        break;
      case "ArrowDown":
        target = addDays(date, 7);
        break;
      case "Home":
        target = startOfWeek(date);
        break;
      case "End":
        target = addDays(startOfWeek(date), 6);
        break;
      case "PageUp":
        target = addMonths(date, event.shiftKey ? -12 : -1);
        break;
      case "PageDown":
        target = addMonths(date, event.shiftKey ? 12 : 1);
        break;
      case "Enter":
      case " ":
        event.preventDefault();
        selectDate(date);
        return;
      default:
        return;
    }

    event.preventDefault();
    focusDate(target);
  }

  function handleContentKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    event.stopPropagation();

    if (event.key === "Escape") {
      event.preventDefault();
      setOpen(false);
    }
  }

  function changeMonthValue(month: number) {
    changeMonth(monthDate(viewDate.getFullYear(), month));
  }

  function changeYearValue(year: number) {
    changeMonth(monthDate(year, viewDate.getMonth()));
  }

  const today = getToday();
  const todayDisabled = !isWithinRange(today, validMinDate, validMaxDate);
  const triggerText =
    displayValue ?? (selectedDate ? dateFormatter.format(selectedDate) : "Choose date");
  const errorId = errorMessage ? `${monthHeadingId}-error` : undefined;
  const describedBy = [valueDescriptionId, errorId].filter(Boolean).join(" ");

  return (
    <Popover.Root open={open} onOpenChange={changeOpen}>
      <Popover.Trigger asChild>
        <button
          type="button"
          className={`ds-field flex min-h-control-compact min-w-0 w-full items-center justify-between gap-1 px-1 text-left text-sm tabular-nums cursor-pointer pointer-coarse:min-h-control-touch ${className ?? ""}`}
          data-field-variant="inline"
          aria-label={label}
          aria-invalid={invalid || !selectedDate || undefined}
          aria-describedby={describedBy}
          data-keyboard-ignore
          disabled={disabled}
        >
          <span className={displayValue ? "min-w-0" : "min-w-0 truncate"}>{triggerText}</span>
          <ChevronDown className="size-icon-sm shrink-0 text-tertiary" aria-hidden="true" />
        </button>
      </Popover.Trigger>

      <Popover.Portal>
        <Popover.Content
          align="start"
          sideOffset={6}
          collisionPadding={8}
          aria-label={`${label} date picker`}
          className="z-50 w-[min(17.5rem,calc(100vw-0.5rem))] overflow-y-auto overscroll-contain rounded-panel border border-border bg-surface p-3 text-primary shadow-md max-[640px]:w-[min(20rem,calc(100vw-1rem))]"
          style={{
            maxHeight:
              "calc(100dvh - env(safe-area-inset-top) - env(safe-area-inset-bottom) - 1rem)",
          }}
          data-keyboard-ignore
          onOpenAutoFocus={(event) => {
            event.preventDefault();
            gridRef.current
              ?.querySelector<HTMLButtonElement>(
                `[data-date="${getDateKey(focusedDate)}"]:not(:disabled)`,
              )
              ?.focus({ preventScroll: true });
          }}
          onKeyDown={handleContentKeyDown}
        >
          <div className="mb-2 flex items-center gap-1">
            <button
              type="button"
              className="ds-field grid size-control-compact shrink-0 place-items-center cursor-pointer pointer-coarse:size-control-touch pointer-coarse:min-w-control-touch"
              data-field-variant="inline"
              aria-label="Previous month"
              disabled={monthIsDisabled(addMonths(viewDate, -1), validMinDate, validMaxDate)}
              onClick={() => changeMonth(addMonths(viewDate, -1))}
            >
              <ChevronLeft className="size-icon-md" aria-hidden="true" />
            </button>

            <h2 id={monthHeadingId} className="sr-only" aria-live="polite">
              {monthYearFormatter.format(viewDate)}
            </h2>

            <select
              className="ds-field min-h-control-regular min-w-0 flex-1 px-2 text-sm font-medium cursor-pointer pointer-coarse:min-h-control-touch"
              data-field-variant="inline"
              aria-label="Month"
              value={viewDate.getMonth()}
              onChange={(event) => changeMonthValue(Number(event.target.value))}
            >
              {Array.from({ length: 12 }, (_, month) => (
                <option
                  key={month}
                  value={month}
                  disabled={monthIsDisabled(
                    monthDate(viewDate.getFullYear(), month),
                    validMinDate,
                    validMaxDate,
                  )}
                >
                  {monthFormatter.format(new Date(2024, month, 1))}
                </option>
              ))}
            </select>

            <select
              className="ds-field min-h-control-regular w-[4.75rem] px-1 text-sm font-medium tabular-nums cursor-pointer pointer-coarse:min-h-control-touch"
              data-field-variant="inline"
              aria-label="Year"
              value={viewDate.getFullYear()}
              onChange={(event) => changeYearValue(Number(event.target.value))}
            >
              {years.map((year) => (
                <option key={year} value={year}>
                  {year}
                </option>
              ))}
            </select>

            <button
              type="button"
              className="ds-field grid size-control-compact shrink-0 place-items-center cursor-pointer pointer-coarse:size-control-touch pointer-coarse:min-w-control-touch"
              data-field-variant="inline"
              aria-label="Next month"
              disabled={monthIsDisabled(addMonths(viewDate, 1), validMinDate, validMaxDate)}
              onClick={() => changeMonth(addMonths(viewDate, 1))}
            >
              <ChevronRight className="size-icon-md" aria-hidden="true" />
            </button>
          </div>

          <div
            className="-mx-1.5 grid grid-cols-7 gap-0 text-center"
            role="grid"
            aria-labelledby={monthHeadingId}
            ref={gridRef}
          >
            <div className="col-span-full grid grid-cols-7 gap-0" role="row">
              {WEEKDAYS.map((weekday) => (
                <div
                  key={weekday.full}
                  className="grid h-7 place-items-center text-xs text-tertiary"
                  role="columnheader"
                  aria-label={weekday.full}
                >
                  {weekday.short.slice(0, 1)}
                </div>
              ))}
            </div>

            {rows.map((week) => (
              <div
                className="col-span-full grid grid-cols-7 gap-0"
                role="row"
                key={getDateKey(week[0])}
              >
                {week.map((date) => {
                  const key = getDateKey(date);
                  const isSelected = selectedDate ? isSameDay(date, selectedDate) : false;
                  const isToday = isSameDay(date, today);
                  const outsideMonth = !isSameMonth(date, viewDate);
                  const dateDisabled = !isWithinRange(date, validMinDate, validMaxDate);
                  const isFocused = isSameDay(date, focusedDate);

                  return (
                    <div
                      key={key}
                      className="grid place-items-center"
                      role="gridcell"
                      aria-selected={isSelected}
                    >
                      <button
                        type="button"
                        className="relative grid aspect-square w-full min-w-0 place-items-center rounded-control border border-transparent bg-transparent p-0 text-sm tabular-nums text-primary cursor-pointer hover:bg-surface-hover focus-visible:z-10 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-strong data-[outside=true]:text-tertiary data-[today=true]:bg-accent-subtle data-[today=true]:font-semibold data-[selected=true]:!bg-accent data-[selected=true]:font-semibold data-[selected=true]:text-accent-foreground disabled:cursor-not-allowed disabled:opacity-40 pointer-coarse:min-h-control-touch pointer-coarse:aspect-auto"
                        data-date={key}
                        data-outside={outsideMonth}
                        data-today={isToday}
                        data-selected={isSelected}
                        aria-label={fullDateFormatter.format(date)}
                        aria-current={isToday ? "date" : undefined}
                        disabled={dateDisabled}
                        tabIndex={isFocused && !dateDisabled ? 0 : -1}
                        onClick={() => selectDate(date)}
                        onKeyDown={(event) => handleDayKeyDown(event, date)}
                      >
                        {date.getDate()}
                      </button>
                    </div>
                  );
                })}
              </div>
            ))}
          </div>

          <div className="mt-2 flex justify-end border-t border-border pt-2">
            <button
              type="button"
              className="ds-field min-h-control-regular px-2 text-sm font-medium text-secondary cursor-pointer disabled:cursor-not-allowed disabled:opacity-55 pointer-coarse:min-h-control-touch"
              data-field-variant="inline"
              disabled={todayDisabled}
              onClick={() => selectDate(today)}
            >
              Today
            </button>
          </div>
        </Popover.Content>
      </Popover.Portal>
      {errorMessage && (
        <span id={errorId} className="sr-only">
          {errorMessage}
        </span>
      )}
      <span id={valueDescriptionId} className="sr-only">
        {triggerText}
      </span>
    </Popover.Root>
  );
}
