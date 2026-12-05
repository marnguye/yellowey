import { useLayoutEffect, useRef, useState } from "react";

import type { FormEvent, KeyboardEvent } from "react";

import { AlignLeft, CalendarDays, Clock, MapPin, X } from "lucide-react";

import {
  Button,
  DatePicker,
  IconButton,
  Separator,
  Switch,
} from "../../../../design-system/components";

import type { CreateEventInput } from "../../event.types";

import {
  formToEvent,
  isEventFormDirty,
  moveFormStart,
  type EventFormValues,
} from "../../utils/eventForm";

import { EVENT_LIMITS } from "../../utils/eventValidation";

interface EventFormProps {
  mode: "create" | "edit";
  initialValues: EventFormValues;
  onSubmit: (input: CreateEventInput) => void;
  onCancel: () => void;
}

const INPUT_CLASS =
  "ds-field min-h-control-compact w-full min-w-0 p-1 text-sm tabular-nums pointer-coarse:min-h-control-touch pointer-coarse:text-base";

const TEXT_INPUT_CLASS =
  "ds-field min-h-control-regular w-full min-w-0 px-2 text-sm placeholder:text-tertiary pointer-coarse:min-h-control-touch pointer-coarse:text-base";

export function EventForm({ mode, initialValues, onSubmit, onCancel }: EventFormProps) {
  const formRef = useRef<HTMLFormElement>(null);
  const titleRef = useRef<HTMLInputElement>(null);
  const keepEditingRef = useRef<HTMLDivElement>(null);
  const submittedRef = useRef(false);

  const [values, setValues] = useState<EventFormValues>(initialValues);
  const [error, setError] = useState("");
  const [confirmDiscard, setConfirmDiscard] = useState(false);

  const isDirty = isEventFormDirty(values, initialValues);
  const isCreating = mode === "create";
  const propertyClass = `grid min-h-control-regular items-center gap-2 rounded-control px-2 text-sm hover:bg-surface-hover pointer-coarse:min-h-control-touch ${
    values.allDay
      ? "grid-cols-[16px_52px_minmax(0,1fr)]"
      : "grid-cols-[16px_44px_minmax(0,1fr)_minmax(84px,0.8fr)] max-[390px]:grid-cols-[16px_44px_minmax(0,1fr)_minmax(72px,0.7fr)]"
  }`;

  useLayoutEffect(() => {
    titleRef.current?.focus({ preventScroll: true });

    if (mode === "edit") {
      titleRef.current?.select();
    }
  }, [mode]);

  useLayoutEffect(() => {
    if (confirmDiscard) {
      keepEditingRef.current?.querySelector("button")?.focus({ preventScroll: true });
    }
  }, [confirmDiscard]);

  function updateField<K extends keyof EventFormValues>(field: K, value: EventFormValues[K]) {
    setValues((current) => ({ ...current, [field]: value }));
    setError("");
  }

  function updateStart(date: string, startTime: string) {
    setValues((current) => moveFormStart(current, date, startTime));
    setError("");
  }

  function continueEditing() {
    setConfirmDiscard(false);
    requestAnimationFrame(() => titleRef.current?.focus({ preventScroll: true }));
  }

  function requestClose() {
    if (isDirty) {
      setConfirmDiscard(true);
    } else {
      onCancel();
    }
  }

  function handleKeyDown(event: KeyboardEvent<HTMLFormElement>) {
    if (event.nativeEvent.isComposing) {
      return;
    }

    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();

      if (confirmDiscard) {
        continueEditing();
      } else {
        requestClose();
      }
      return;
    }

    if (event.key === "Enter" && (event.metaKey || event.ctrlKey) && !confirmDiscard) {
      event.preventDefault();
      event.stopPropagation();
      formRef.current?.requestSubmit();
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (confirmDiscard || submittedRef.current) {
      return;
    }

    try {
      const input = formToEvent(values);

      submittedRef.current = true;
      onSubmit(input);
    } catch (error) {
      submittedRef.current = false;
      setError(error instanceof Error ? error.message : "Unable to save event.");
    }
  }

  return (
    <form
      ref={formRef}
      className="flex min-h-0 min-w-0 flex-1 flex-col"
      data-keyboard-ignore
      onSubmit={handleSubmit}
      onKeyDown={handleKeyDown}
    >
      <header className="flex min-h-[var(--toolbar-height)] shrink-0 items-center justify-between gap-2 border-b border-border px-4 compact:min-h-14">
        <h2 id="event-inspector-title" className="m-0 text-base font-semibold leading-tight">
          {isCreating ? "New event" : "Edit event"}
        </h2>
        <IconButton type="button" icon={X} aria-label="Close event editor" onClick={requestClose} />
      </header>

      <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-y-auto overscroll-contain p-4">
        <fieldset
          className="flex min-w-0 flex-1 flex-col gap-3 border-0 p-0 disabled:opacity-60"
          disabled={confirmDiscard}
        >
          <input
            ref={titleRef}
            id="event-title"
            className="ds-field min-h-9 w-full min-w-0 px-0 py-1 text-[1.375rem] font-semibold leading-tight tracking-tight placeholder:text-tertiary"
            data-field-variant="inline"
            aria-label="Event title"
            value={values.title}
            placeholder="Event title"
            maxLength={EVENT_LIMITS.title}
            required
            onChange={(event) => updateField("title", event.target.value)}
          />

          <div className="flex min-h-control-touch items-center justify-between gap-3 px-2 text-sm text-secondary">
            <span>All day</span>
            <Switch
              aria-label="All day"
              checked={values.allDay}
              onCheckedChange={(checked) => updateField("allDay", checked)}
            />
          </div>

          <div className="flex flex-col gap-1">
            <div className={propertyClass}>
              <CalendarDays className="size-icon-md text-tertiary" aria-hidden="true" />
              <span className="text-secondary">Starts</span>
              <DatePicker
                className="justify-self-start"
                value={values.date}
                label="Starts date"
                invalid={Boolean(error)}
                errorMessage={error}
                onChange={(date) => updateStart(date, values.startTime)}
              />
              {!values.allDay && (
                <input
                  className={INPUT_CLASS}
                  data-field-variant="inline"
                  aria-label="Starts time"
                  type="time"
                  value={values.startTime}
                  required
                  onChange={(event) => updateStart(values.date, event.target.value)}
                />
              )}
            </div>

            <div className={propertyClass}>
              <Clock className="size-icon-md text-tertiary" aria-hidden="true" />
              <span className="text-secondary">Ends</span>
              <DatePicker
                className="justify-self-start"
                value={values.endDate}
                label="Ends date"
                minDate={values.date}
                invalid={Boolean(error)}
                errorMessage={error}
                onChange={(date) => updateField("endDate", date)}
              />
              {!values.allDay && (
                <input
                  className={INPUT_CLASS}
                  data-field-variant="inline"
                  aria-label="Ends time"
                  type="time"
                  value={values.endTime}
                  required
                  onChange={(event) => updateField("endTime", event.target.value)}
                />
              )}
            </div>
          </div>

          <Separator />

          <label className="grid gap-1">
            <span className="flex items-center gap-2 px-2 text-xs text-secondary">
              <MapPin className="size-icon-md text-tertiary" aria-hidden="true" />
              Location
            </span>
            <input
              className={TEXT_INPUT_CLASS}
              data-field-variant="inline"
              aria-label="Location"
              value={values.location}
              placeholder="Add location"
              maxLength={EVENT_LIMITS.location}
              onChange={(event) => updateField("location", event.target.value)}
            />
          </label>

          <Separator />

          <label className="grid min-h-24 flex-1 content-start gap-1">
            <span className="flex items-center gap-2 px-2 text-xs text-secondary">
              <AlignLeft className="size-icon-md text-tertiary" aria-hidden="true" />
              Description
            </span>
            <textarea
              className={`${TEXT_INPUT_CLASS} min-h-20 resize-y py-1`}
              data-field-variant="inline"
              aria-label="Description"
              value={values.description}
              placeholder="Add description..."
              maxLength={EVENT_LIMITS.description}
              onChange={(event) => updateField("description", event.target.value)}
            />
          </label>

          {error && (
            <p className="m-0 text-sm text-danger" role="alert">
              {error}
            </p>
          )}
        </fieldset>
      </div>

      <footer className="flex shrink-0 flex-col gap-3 border-t border-border px-4 py-3">
        {confirmDiscard ? (
          <div className="flex flex-col gap-3">
            <p className="m-0 text-sm font-medium text-primary" role="alert">
              Discard unsaved changes?
            </p>
            <div className="flex flex-wrap items-center justify-end gap-2">
              <div ref={keepEditingRef}>
                <Button type="button" variant="neutral" onClick={continueEditing}>
                  Keep editing
                </Button>
              </div>
              <Button type="button" variant="danger" onClick={onCancel}>
                Discard
              </Button>
            </div>
          </div>
        ) : (
          <>
            <div className="flex flex-wrap items-center justify-end gap-2">
              <Button type="button" variant="quiet" onClick={requestClose}>
                Cancel
              </Button>
              <Button type="submit" variant="accent" disabled={!values.title.trim()}>
                {isCreating ? "Create event" : "Save changes"}
              </Button>
            </div>
            <div className="flex justify-between gap-2 text-xs text-tertiary compact:hidden pointer-coarse:hidden">
              <span>Esc to cancel</span>
              <span>⌘ Enter to save</span>
            </div>
          </>
        )}
      </footer>
    </form>
  );
}
