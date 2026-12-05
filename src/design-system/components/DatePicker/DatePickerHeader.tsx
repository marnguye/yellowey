import { ChevronLeft, ChevronRight } from "lucide-react";

import { addMonths } from "../../../shared/calendarDate";
import { IconButton } from "../IconButton";
import { isMonthDisabled } from "./datePickerDates";
import type { DateRange } from "./datePickerDates";
import type { DatePickerState } from "./useDatePicker";

interface DatePickerHeaderProps {
  picker: DatePickerState;
  range: DateRange;
  headingId: string;
  monthLabel: string;
  heading: string;
}

const TOGGLE_CLASS =
  "ds-field min-h-control-regular cursor-pointer px-2 text-sm font-medium tabular-nums pointer-coarse:min-h-control-touch";

export function DatePickerHeader({
  picker,
  range,
  headingId,
  monthLabel,
  heading,
}: DatePickerHeaderProps) {
  const { focusedDate, panel } = picker;

  return (
    <div className="mb-2 flex items-center gap-1">
      <h2 id={headingId} className="sr-only" aria-live="polite">
        {heading}
      </h2>

      <button
        type="button"
        className={TOGGLE_CLASS}
        data-field-variant="inline"
        aria-label={`Choose month, ${monthLabel}`}
        aria-expanded={panel === "months"}
        onClick={() => picker.showPanel("months")}
      >
        {monthLabel}
      </button>

      <button
        type="button"
        className={`${TOGGLE_CLASS} mr-auto`}
        data-field-variant="inline"
        aria-label={`Choose year, ${focusedDate.getFullYear()}`}
        aria-expanded={panel === "years"}
        onClick={() => picker.showPanel("years")}
      >
        {focusedDate.getFullYear()}
      </button>

      <IconButton
        icon={ChevronLeft}
        size="compact"
        aria-label="Previous month"
        disabled={isMonthDisabled(addMonths(focusedDate, -1), range)}
        onClick={() => picker.stepMonth(-1)}
      />

      <IconButton
        icon={ChevronRight}
        size="compact"
        aria-label="Next month"
        disabled={isMonthDisabled(addMonths(focusedDate, 1), range)}
        onClick={() => picker.stepMonth(1)}
      />
    </div>
  );
}
