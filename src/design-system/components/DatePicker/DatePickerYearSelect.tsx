import { clampDate, getYearOptions, withMonth } from "./datePickerDates";
import type { DateRange } from "./datePickerDates";
import type { DatePickerState } from "./useDatePicker";

interface DatePickerYearSelectProps {
  picker: DatePickerState;
  range: DateRange;
}

export function DatePickerYearSelect({ picker, range }: DatePickerYearSelectProps) {
  const current = picker.focusedDate.getFullYear();

  function select(year: number) {
    const target = clampDate(
      withMonth(picker.focusedDate, year, picker.focusedDate.getMonth()),
      range,
    );

    picker.showMonth(target.getFullYear(), target.getMonth());
  }

  return (
    <div
      className="grid max-h-60 grid-cols-4 gap-1 overflow-y-auto overscroll-contain"
      role="group"
      aria-label="Years"
    >
      {getYearOptions(current, range).map((year) => (
        <button
          key={year}
          type="button"
          className="ds-option"
          aria-pressed={year === current}
          data-autofocus={year === current || undefined}
          onClick={() => select(year)}
        >
          {year}
        </button>
      ))}
    </div>
  );
}
