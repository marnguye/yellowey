import type { ViewCommandId } from "../../../app/commands/command.types";
import type { CalendarView, CustomDayCount } from "../calendar.types";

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

export function getViewCommand(view: CalendarView): ViewCommandId {
  return typeof view === "number" ? `calendar.view.${view}days` : `calendar.view.${view}`;
}
