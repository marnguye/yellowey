import type { Ref } from "react";

import { AlignLeft, CalendarDays, Clock, MapPin } from "lucide-react";

import { useTimeFormat } from "../../../../app/preferences/useTimeFormat";
import { useDateFormat } from "../../../../app/preferences/useDateFormat";
import { useWeekStart } from "../../../../app/preferences/useWeekStart";
import { DatePicker, Select, Switch, TimePicker } from "../../../../design-system/components";
import type { Calendar } from "../../../calendars/calendar.types";

import type { EventFormValues } from "../../utils/eventForm";

import { EVENT_LIMITS } from "../../utils/eventValidation";

import { EventPropertyRow } from "./EventPropertyRow";

interface EventEditorFieldsProps {
  values: EventFormValues;
  titleRef: Ref<HTMLInputElement>;
  error: string;
  disabled: boolean;
  calendars: readonly Calendar[];
  calendarDisabled: boolean;

  onChange: <K extends keyof EventFormValues>(field: K, value: EventFormValues[K]) => void;

  onStartChange: (date: string, time: string) => void;
}

const TEXT_FIELD_CLASS =
  "ds-field min-h-control-regular w-full min-w-0 px-2 text-sm placeholder:text-tertiary pointer-coarse:min-h-control-touch pointer-coarse:text-base";

export function EventEditorFields({
  values,
  titleRef,
  error,
  disabled,
  calendars,
  calendarDisabled,
  onChange,
  onStartChange,
}: EventEditorFieldsProps) {
  const timeFormat = useTimeFormat();
  const dateFormat = useDateFormat();
  const weekStart = useWeekStart();

  return (
    <fieldset
      className="m-0 flex min-w-0 flex-col gap-1.5 border-0 p-0 disabled:opacity-60"
      disabled={disabled}
    >
      <input
        ref={titleRef}
        className="ds-field mb-1 min-h-control-touch w-full min-w-0 px-2.5 text-lg font-medium placeholder:text-tertiary"
        aria-label="Event title"
        value={values.title}
        placeholder="Event title"
        maxLength={EVENT_LIMITS.title}
        required
        onChange={(event) => onChange("title", event.target.value)}
      />

      <EventPropertyRow icon={CalendarDays}>
        <Select
          label="Calendar"
          value={values.calendarId}
          options={calendars.map((calendar) => ({
            value: calendar.id,
            label:
              calendar.source === "google" && calendar.accountEmail
                ? `${calendar.accountEmail} · ${calendar.name}`
                : calendar.name,
            disabled: !["owner", "writer"].includes(calendar.accessLevel),
          }))}
          onChange={(calendarId) => onChange("calendarId", calendarId)}
          disabled={disabled || calendarDisabled}
          className="w-full"
        />
      </EventPropertyRow>

      {!values.allDay && (
        <EventPropertyRow icon={Clock}>
          <TimePicker
            label="Starts time"
            format={timeFormat}
            value={values.startTime}
            invalid={Boolean(error)}
            onChange={(time) => onStartChange(values.date, time)}
          />
          <span className="text-tertiary" aria-hidden="true">
            →
          </span>
          <TimePicker
            label="Ends time"
            format={timeFormat}
            value={values.endTime}
            invalid={Boolean(error)}
            onChange={(time) => onChange("endTime", time)}
          />
        </EventPropertyRow>
      )}

      <EventPropertyRow icon={CalendarDays}>
        <div className="min-w-0">
          <DatePicker
            label="Starts date"
            dateFormat={dateFormat}
            weekStart={weekStart}
            value={values.date}
            invalid={Boolean(error)}
            errorMessage={error}
            onChange={(date) => onStartChange(date, values.startTime)}
          />
        </div>
        <span className="text-tertiary" aria-hidden="true">
          →
        </span>
        <div className="min-w-0">
          <DatePicker
            label="Ends date"
            dateFormat={dateFormat}
            weekStart={weekStart}
            value={values.endDate}
            minDate={values.date}
            invalid={Boolean(error)}
            errorMessage={error}
            onChange={(date) => onChange("endDate", date)}
          />
        </div>
      </EventPropertyRow>

      {error && (
        <p className="m-0 pl-6 text-sm text-danger" role="alert">
          {error}
        </p>
      )}

      <div className="flex min-h-control-regular items-center justify-between gap-3 pl-6 text-sm pointer-coarse:min-h-control-touch">
        <span>All day</span>

        <Switch
          aria-label="All day"
          checked={values.allDay}
          onCheckedChange={(checked) => onChange("allDay", checked)}
        />
      </div>

      <EventPropertyRow icon={MapPin}>
        <input
          className={TEXT_FIELD_CLASS}
          data-field-variant="inline"
          aria-label="Location"
          value={values.location}
          placeholder="Add location"
          maxLength={EVENT_LIMITS.location}
          onChange={(event) => onChange("location", event.target.value)}
        />
      </EventPropertyRow>

      <EventPropertyRow icon={AlignLeft}>
        <textarea
          className={`${TEXT_FIELD_CLASS} min-h-12 resize-y py-2`}
          data-field-variant="inline"
          aria-label="Description"
          value={values.description}
          placeholder="Add description"
          maxLength={EVENT_LIMITS.description}
          onChange={(event) => onChange("description", event.target.value)}
        />
      </EventPropertyRow>
    </fieldset>
  );
}
