import type { CalendarView, CustomDayCount, TimeGridView } from "../calendar.types";

import { addDays, addMonths, startOfWeek } from "./calendarDate";

const monthFormatter = new Intl.DateTimeFormat("en", {
  month: "long",
  year: "numeric",
});

const dayFormatter = new Intl.DateTimeFormat("en", {
  month: "long",
  day: "numeric",
  year: "numeric",
});

const rangeFormatter = new Intl.DateTimeFormat("en", {
  month: "short",
  day: "numeric",
  year: "numeric",
});

export const CUSTOM_DAY_COUNTS: readonly CustomDayCount[] = [2, 3, 4, 5, 6];

export const CALENDAR_VIEWS: readonly {
  value: CalendarView;
  label: string;
  shortcut: string;
}[] = [
  { value: "day", label: "Day", shortcut: "d" },
  ...CUSTOM_DAY_COUNTS.map((count) => ({
    value: count,
    label: `${count} days`,
    shortcut: String(count),
  })),
  { value: "week", label: "Week", shortcut: "w" },
  { value: "month", label: "Month", shortcut: "m" },
];

export function getDayCount(view: TimeGridView): number {
  if (view === "day") {
    return 1;
  }

  return view === "week" ? 7 : view;
}

export function getVisibleDays(anchor: Date, view: TimeGridView): Date[] {
  const start = view === "week" ? startOfWeek(anchor) : anchor;

  return Array.from({ length: getDayCount(view) }, (_, index) => addDays(start, index));
}

export function movePeriod(date: Date, view: CalendarView, direction: -1 | 1): Date {
  return view === "month"
    ? addMonths(date, direction)
    : addDays(date, direction * getDayCount(view));
}

export function getCalendarPeriodLabel(date: Date, view: CalendarView): string {
  if (view === "month") {
    return monthFormatter.format(date);
  }

  if (view === "day") {
    return dayFormatter.format(date);
  }

  const days = getVisibleDays(date, view);

  return rangeFormatter.formatRange(days[0], days[days.length - 1]);
}
