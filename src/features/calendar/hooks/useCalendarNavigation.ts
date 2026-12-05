import { useCallback, useMemo, useState } from "react";

import type { CommandRegistry } from "../../../app/commands/command.types";
import type { CalendarView } from "../calendar.types";

import {
  addDays,
  addMonths,
  endOfMonth,
  getDateKey,
  getToday,
  startOfMonth,
} from "../utils/calendarDate";
import { CUSTOM_DAY_COUNTS, getVisibleDays, movePeriod } from "../utils/calendarPeriod";

export function useCalendarNavigation() {
  const [{ selectedDate, anchorDate }, setDates] = useState(() => {
    const today = getToday();

    return { selectedDate: today, anchorDate: today };
  });
  const [view, setViewState] = useState<CalendarView>("month");

  const setSelectedDate = useCallback((next: Date | ((date: Date) => Date)) => {
    setDates((current) => {
      const date = typeof next === "function" ? next(current.selectedDate) : next;

      return { selectedDate: date, anchorDate: date };
    });
  }, []);

  const selectVisibleDate = useCallback(
    (date: Date) => {
      setDates((current) => {
        const visible =
          view !== "month" &&
          getVisibleDays(current.anchorDate, view).some(
            (day) => getDateKey(day) === getDateKey(date),
          );

        return { selectedDate: date, anchorDate: visible ? current.anchorDate : date };
      });
    },
    [view],
  );

  const setView = useCallback((next: CalendarView) => {
    setViewState(next);
    setDates((current) => ({ ...current, anchorDate: current.selectedDate }));
  }, []);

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

      ...Object.fromEntries(
        CUSTOM_DAY_COUNTS.map((count) => [
          `calendar.view.${count}days`,
          { label: `${count} day view`, execute: () => setView(count) },
        ]),
      ),
    }),
    [view, setView, setSelectedDate],
  );

  return {
    selectedDate,
    anchorDate,
    setSelectedDate,
    selectVisibleDate,
    view,
    setView,
    commands,
  };
}
