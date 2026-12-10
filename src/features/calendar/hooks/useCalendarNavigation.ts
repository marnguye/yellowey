import { useCallback, useMemo, useState } from "react";

import { useWeekStart } from "../../../app/preferences/useWeekStart";
import type { CommandRegistry } from "../../../app/commands/command.types";
import type { CalendarView } from "../calendar.types";

import {
  addMonths,
  endOfMonth,
  getDateKey,
  getToday,
  startOfMonth,
} from "../../../shared/calendarDate";
import { getVisibleDays, movePeriod } from "../utils/calendarPeriod";
import { CALENDAR_VIEWS, getViewCommand } from "../utils/calendarViews";

export function useCalendarNavigation(initialView: CalendarView = "month") {
  const weekStart = useWeekStart();
  const [{ selectedDate, anchorDate }, setDates] = useState(() => {
    const today = getToday();

    return { selectedDate: today, anchorDate: today };
  });
  const [view, setViewState] = useState<CalendarView>(initialView);

  const setSelectedDate = useCallback((next: Date | ((date: Date) => Date)) => {
    setDates((current) => {
      const date = typeof next === "function" ? next(current.selectedDate) : next;

      return { selectedDate: date, anchorDate: date };
    });
  }, []);

  const movePage = useCallback(
    (direction: -1 | 1, count = 1) =>
      setDates((current) => {
        let selectedDate = current.selectedDate;
        let anchorDate = current.anchorDate;

        for (let step = 0; step < count; step++) {
          selectedDate = movePeriod(selectedDate, view, direction);
          anchorDate = movePeriod(anchorDate, view, direction);
        }

        return { selectedDate, anchorDate };
      }),
    [view],
  );

  const selectVisibleDate = useCallback(
    (date: Date) => {
      setDates((current) => {
        const visible =
          view !== "month" &&
          getVisibleDays(current.anchorDate, view, weekStart).some(
            (day) => getDateKey(day) === getDateKey(date),
          );

        return { selectedDate: date, anchorDate: visible ? current.anchorDate : date };
      });
    },
    [view, weekStart],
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

      "calendar.nextMonth": {
        label: "Next month",
        execute: (count = 1) => setSelectedDate((date) => addMonths(date, count)),
      },

      "calendar.previousMonth": {
        label: "Previous month",
        execute: (count = 1) => setSelectedDate((date) => addMonths(date, -count)),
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
        execute: (count) => movePage(1, count),
      },

      "calendar.previousPeriod": {
        label: "Previous period",
        execute: (count) => movePage(-1, count),
      },

      ...Object.fromEntries(
        CALENDAR_VIEWS.map(({ value, label }) => [
          getViewCommand(value),
          { label: `${label} view`, execute: () => setView(value) },
        ]),
      ),
    }),
    [setView, setSelectedDate, movePage],
  );

  return {
    selectedDate,
    anchorDate,
    setSelectedDate,
    movePage,
    selectVisibleDate,
    view,
    setView,
    commands,
  };
}
