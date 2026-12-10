import { useWeekStart } from "../../../../app/preferences/useWeekStart";
import { useDateFormat } from "../../../../app/preferences/useDateFormat";
import { DatePicker } from "../../../../design-system/components";
import { calendarDateToLocalDate, getDateKey } from "../../../../shared/calendarDate";
import type { CalendarView } from "../../calendar.types";
import { getCalendarPeriodLabel } from "../../utils/calendarPeriod";
import { getVisibleDays } from "../../utils/calendarPeriod";
import { getIsoWeek } from "../../../../shared/isoWeek";

interface CalendarToolbarHeadingProps {
  selectedDate: Date;
  periodDate: Date;
  view: CalendarView;
  onSelectDate: (date: Date) => void;
}

export function CalendarToolbarHeading({
  selectedDate,
  periodDate,
  view,
  onSelectDate,
}: CalendarToolbarHeadingProps) {
  const weekStart = useWeekStart();
  const dateFormat = useDateFormat();
  const label = getCalendarPeriodLabel(periodDate, view, weekStart);
  const weeks = view === "month" ? [] : getVisibleDays(periodDate, view, weekStart);
  const firstWeek = weeks.length ? getIsoWeek(weeks[0]) : null;
  const lastWeek = weeks.length ? getIsoWeek(weeks[weeks.length - 1]) : null;
  const weekLabel =
    firstWeek && lastWeek
      ? firstWeek.week === lastWeek.week && firstWeek.weekYear === lastWeek.weekYear
        ? `W${String(firstWeek.week).padStart(2, "0")}`
        : `W${String(firstWeek.week).padStart(2, "0")}–${String(lastWeek.week).padStart(2, "0")}`
      : "";

  return (
    <h1
      className="m-0 flex min-w-0 items-center gap-2 text-primary short:flex-1"
      aria-live="polite"
    >
      <DatePicker
        variant="heading"
        weekStart={weekStart}
        dateFormat={dateFormat}
        label={`${label}, go to date`}
        displayValue={label}
        value={getDateKey(selectedDate)}
        onChange={(value) => onSelectDate(calendarDateToLocalDate(value))}
      />
      {view !== "month" && (
        <span className="shrink-0 text-xs tabular-nums text-tertiary">{weekLabel}</span>
      )}
    </h1>
  );
}
