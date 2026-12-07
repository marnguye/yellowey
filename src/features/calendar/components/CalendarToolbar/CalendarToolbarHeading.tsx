import { useWeekStart } from "../../../../app/preferences/useWeekStart";
import { useDateFormat } from "../../../../app/preferences/useDateFormat";
import { DatePicker } from "../../../../design-system/components";
import { calendarDateToLocalDate, getDateKey } from "../../../../shared/calendarDate";
import type { CalendarView } from "../../calendar.types";
import { getCalendarPeriodLabel } from "../../utils/calendarPeriod";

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

  return (
    <h1 className="m-0 flex min-w-0 text-primary short:flex-1" aria-live="polite">
      <DatePicker
        variant="heading"
        weekStart={weekStart}
        dateFormat={dateFormat}
        label={`${label}, go to date`}
        displayValue={label}
        value={getDateKey(selectedDate)}
        onChange={(value) => onSelectDate(calendarDateToLocalDate(value))}
      />
    </h1>
  );
}
