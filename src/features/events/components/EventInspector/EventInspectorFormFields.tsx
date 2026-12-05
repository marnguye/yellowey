import type { Ref } from "react";

import { AlignLeft, MapPin } from "lucide-react";

import { Switch } from "../../../../design-system/components";

import type { EventFormValues } from "../../utils/eventForm";

import { EVENT_LIMITS } from "../../utils/eventValidation";

import { EventInspectorDateTimeField } from "./EventInspectorDateTimeField";

interface EventInspectorFormFieldsProps {
  values: EventFormValues;
  titleRef: Ref<HTMLInputElement>;
  error: string;
  disabled: boolean;

  onChange: <K extends keyof EventFormValues>(field: K, value: EventFormValues[K]) => void;

  onStartChange: (date: string, time: string) => void;
}

const TEXT_FIELD_CLASS =
  "ds-field min-h-control-regular w-full min-w-0 px-2 text-sm placeholder:text-tertiary pointer-coarse:min-h-control-touch pointer-coarse:text-base";

export function EventInspectorFormFields({
  values,
  titleRef,
  error,
  disabled,
  onChange,
  onStartChange,
}: EventInspectorFormFieldsProps) {
  return (
    <fieldset
      className="m-0 flex min-w-0 flex-1 flex-col gap-5 border-0 p-0 disabled:opacity-60"
      disabled={disabled}
    >
      <input
        ref={titleRef}
        id="event-title"
        className="ds-field min-h-12 w-full min-w-0 px-3 py-2 text-[1.375rem] font-semibold leading-tight tracking-tight placeholder:text-tertiary"
        aria-label="Event title"
        value={values.title}
        placeholder="Event title"
        maxLength={EVENT_LIMITS.title}
        required
        onChange={(event) => onChange("title", event.target.value)}
      />

      <div className="flex flex-col gap-2">
        <div className="flex min-h-control-regular items-center justify-between gap-3 text-sm pointer-coarse:min-h-control-touch">
          <span>All day</span>

          <Switch
            aria-label="All day"
            checked={values.allDay}
            onCheckedChange={(checked) => onChange("allDay", checked)}
          />
        </div>

        <EventInspectorDateTimeField
          label="Starts"
          date={values.date}
          time={values.startTime}
          allDay={values.allDay}
          error={error}
          onDateChange={(date) => onStartChange(date, values.startTime)}
          onTimeChange={(time) => onStartChange(values.date, time)}
        />

        <EventInspectorDateTimeField
          label="Ends"
          date={values.endDate}
          time={values.endTime}
          allDay={values.allDay}
          minDate={values.date}
          error={error}
          onDateChange={(date) => onChange("endDate", date)}
          onTimeChange={(time) => onChange("endTime", time)}
        />
      </div>

      <label className="grid min-w-0 gap-2">
        <span className="flex items-center gap-2 text-sm font-medium">
          <MapPin className="size-icon-md text-secondary" aria-hidden="true" />
          Location
        </span>

        <input
          className={TEXT_FIELD_CLASS}
          data-field-variant="inline"
          aria-label="Location"
          value={values.location}
          placeholder="Add location"
          maxLength={EVENT_LIMITS.location}
          onChange={(event) => onChange("location", event.target.value)}
        />
      </label>

      <label className="grid min-w-0 content-start gap-2">
        <span className="flex items-center gap-2 text-sm font-medium">
          <AlignLeft className="size-icon-md text-secondary" aria-hidden="true" />
          Description
        </span>

        <textarea
          className={`${TEXT_FIELD_CLASS} min-h-28 resize-y py-2`}
          data-field-variant="inline"
          aria-label="Description"
          value={values.description}
          placeholder="Add description..."
          maxLength={EVENT_LIMITS.description}
          onChange={(event) => onChange("description", event.target.value)}
        />
      </label>

      {error && (
        <p className="m-0 text-sm text-danger" role="alert">
          {error}
        </p>
      )}
    </fieldset>
  );
}
