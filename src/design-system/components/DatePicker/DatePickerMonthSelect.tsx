import { isMonthDisabled, withMonth } from "./datePickerDates";
import type { DateRange } from "./datePickerDates";
import type { DatePickerState } from "./useDatePicker";

interface DatePickerMonthSelectProps {
  picker: DatePickerState;
  range: DateRange;
  locale: string;
}

export function DatePickerMonthSelect({ picker, range, locale }: DatePickerMonthSelectProps) {
  const formatter = new Intl.DateTimeFormat(locale, { month: "short" });
  const year = picker.focusedDate.getFullYear();

  return (
    <div className="grid grid-cols-3 gap-1" role="group" aria-label="Months">
      {Array.from({ length: 12 }, (_, month) => {
        const selected = month === picker.focusedDate.getMonth();

        return (
          <button
            key={month}
            type="button"
            className="ds-option"
            aria-pressed={selected}
            data-autofocus={selected || undefined}
            disabled={isMonthDisabled(withMonth(picker.focusedDate, year, month), range)}
            onClick={() => picker.showMonth(year, month)}
          >
            {formatter.format(new Date(2024, month, 1))}
          </button>
        );
      })}
    </div>
  );
}
