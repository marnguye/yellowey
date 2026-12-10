import type { CalendarView } from "../calendar.types";

export function getSemanticZoomView(view: CalendarView, direction: -1 | 1): CalendarView {
  if (direction === 1) {
    if (view === "month") return "week";
    if (view === "week") return 3;
    if (view === "day" || view === 2 || view === 3) return "day";
    return 3;
  }

  if (view === "day" || view === 2) return 3;
  if (view === 3 || (typeof view === "number" && view < 7)) return "week";
  if (view === "week") return "month";
  return "month";
}
