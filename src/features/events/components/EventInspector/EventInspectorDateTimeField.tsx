import { CalendarDays, Clock } from "lucide-react";

import { DatePicker, TimePicker } from "../../../../design-system/components";
import { EventInspectorPropertyRow } from "./EventInspectorPropertyRow";

interface EventInspectorDateTimeFieldProps {
  label: "Starts" | "Ends";
  date: string;
  time: string;
  allDay: boolean;
  minDate?: string;
  error?: string;
  onDateChange: (date: string) => void;
  onTimeChange: (time: string) => void;
}

export function EventInspectorDateTimeField({
  label,
  date,
  time,
  allDay,
  minDate,
  error,
  onDateChange,
  onTimeChange,
}: EventInspectorDateTimeFieldProps) {
  return (
    <EventInspectorPropertyRow icon={label === "Starts" ? CalendarDays : Clock} label={label}>
      <div className="min-w-[6.5rem] flex-1">
        <DatePicker
          label={`${label} date`}
          value={date}
          minDate={minDate}
          invalid={Boolean(error)}
          errorMessage={error}
          onChange={onDateChange}
        />
      </div>

      {!allDay && (
        <TimePicker
          label={`${label} time`}
          value={time}
          invalid={Boolean(error)}
          onChange={onTimeChange}
        />
      )}
    </EventInspectorPropertyRow>
  );
}
