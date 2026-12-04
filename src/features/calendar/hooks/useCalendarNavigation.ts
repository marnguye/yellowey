import { useMemo, useState } from "react";

import type { CommandRegistry } from "../../../app/commands/command.types";
import type { CalendarView } from "../calendar.types";

import { addDays, addMonths, endOfMonth, getToday, startOfMonth } from "../utils/calendarDate";

function movePeriod(date: Date, view: CalendarView, direction: -1 | 1): Date {
  switch (view) {
    case "day":
      return addDays(date, direction);

    case "week":
      return addDays(date, direction * 7);

    case "month":
      return addMonths(date, direction);
  }
}

export function useCalendarNavigation() {
  const [selectedDate, setSelectedDate] = useState(getToday);
  const [view, setView] = useState<CalendarView>("month");

  const commands = useMemo<CommandRegistry>(
    () => ({
      "calendar.today": {
        label: "Go to today",
        execute: () => setSelectedDate(getToday()),
      },

      "calendar.nextDay": {
        label: "Next day",
        execute: () => setSelectedDate((date) => addDays(date, 1)),
      },

      "calendar.previousDay": {
        label: "Previous day",
        execute: () => setSelectedDate((date) => addDays(date, -1)),
      },

      "calendar.nextWeek": {
        label: "Next week",
        execute: () => setSelectedDate((date) => addDays(date, 7)),
      },

      "calendar.previousWeek": {
        label: "Previous week",
        execute: () => setSelectedDate((date) => addDays(date, -7)),
      },

      "calendar.nextMonth": {
        label: "Next month",
        execute: () => setSelectedDate((date) => addMonths(date, 1)),
      },

      "calendar.previousMonth": {
        label: "Previous month",
        execute: () => setSelectedDate((date) => addMonths(date, -1)),
      },

      "calendar.startOfMonth": {
        label: "Start of month",
        execute: () => setSelectedDate(startOfMonth),
      },

      "calendar.endOfMonth": {
        label: "End of month",
        execute: () => setSelectedDate(endOfMonth),
      },

      "calendar.nextPeriod": {
        label: "Next period",
        execute: () => setSelectedDate((date) => movePeriod(date, view, 1)),
      },

      "calendar.previousPeriod": {
        label: "Previous period",
        execute: () => setSelectedDate((date) => movePeriod(date, view, -1)),
      },

      "calendar.view.day": {
        label: "Day view",
        execute: () => setView("day"),
      },

      "calendar.view.week": {
        label: "Week view",
        execute: () => setView("week"),
      },

      "calendar.view.month": {
        label: "Month view",
        execute: () => setView("month"),
      },
    }),
    [view],
  );

  return {
    selectedDate,
    setSelectedDate,
    view,
    setView,
    commands,
  };
}
