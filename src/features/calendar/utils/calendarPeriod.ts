import type { CalendarView } from "../calendar.types";

import { addDays, startOfWeek } from "./calendarDate";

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

export function getCalendarPeriodLabel(date: Date, view: CalendarView): string {
  switch (view) {
    case "day":
      return dayFormatter.format(date);

    case "month":
      return monthFormatter.format(date);

    case "week": {
      const start = startOfWeek(date);
      const end = addDays(start, 6);

      return rangeFormatter.formatRange(start, end);
    }
  }
}
