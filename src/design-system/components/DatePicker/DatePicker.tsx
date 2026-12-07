import * as Popover from "@radix-ui/react-popover";
import { useId } from "react";

import type { WeekStart } from "../../../shared/calendarDate";
import type { DateFormat } from "../../../shared/dateFormat";
import { formatCalendarDate } from "../../../shared/dateFormat";
import { DatePickerContent } from "./DatePickerContent";
import { DatePickerTrigger } from "./DatePickerTrigger";
import type { DatePickerVariant } from "./DatePickerTrigger";
import { parseDate } from "./datePickerDates";
import { useDatePicker } from "./useDatePicker";

export interface DatePickerProps {
  value: string;
  onChange: (value: string) => void;
  label: string;
  variant?: DatePickerVariant;
  disabled?: boolean;
  minDate?: string;
  maxDate?: string;
  invalid?: boolean;
  errorMessage?: string;
  locale?: string;
  weekStart?: WeekStart;
  className?: string;
  displayValue?: string;
  dateFormat?: DateFormat;
}

export function DatePicker({
  value,
  onChange,
  label,
  variant = "field",
  disabled,
  minDate,
  maxDate,
  invalid,
  errorMessage,
  locale = "en-GB",
  weekStart,
  className,
  displayValue,
  dateFormat = "DD.MM.YYYY",
}: DatePickerProps) {
  const range = { min: minDate, max: maxDate };
  const { contentRef, picker } = useDatePicker(value, range, onChange);
  const selected = parseDate(value);
  const id = useId();
  const text = displayValue ?? (selected ? formatCalendarDate(value, dateFormat) : "Choose date");

  return (
    <Popover.Root open={picker.open} onOpenChange={picker.changeOpen}>
      <DatePickerTrigger
        text={text}
        variant={variant}
        className={className}
        disabled={disabled}
        aria-label={label}
        aria-invalid={invalid || !selected || undefined}
        aria-describedby={errorMessage ? `${id}-value ${id}-error` : `${id}-value`}
      />

      <DatePickerContent
        contentRef={contentRef}
        picker={picker}
        range={range}
        value={value}
        label={label}
        locale={locale}
        dateFormat={dateFormat}
        weekStart={weekStart}
      />

      {errorMessage && (
        <span id={`${id}-error`} className="sr-only">
          {errorMessage}
        </span>
      )}
      <span id={`${id}-value`} className="sr-only">
        {text}
      </span>
    </Popover.Root>
  );
}
