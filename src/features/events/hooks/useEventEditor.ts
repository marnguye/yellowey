import { useLayoutEffect, useRef, useState } from "react";
import type { RefObject } from "react";

import type { CalendarEvent, CreateEventInput } from "../event.types";
import type { Calendar } from "../../calendars/calendar.types";
import type { EventOverlayState } from "../eventOverlay.types";
import { errorMessage } from "../utils/errorMessage";
import {
  draftToForm,
  eventToForm,
  formToEvent,
  moveFormStart,
  type EventFormValues,
} from "../utils/eventForm";
import { areEventFormValuesEqual } from "../utils/eventFormEquality";
import type { EventSaveDisposition } from "../eventEditor.types";

interface UseEventEditorOptions {
  state: EventOverlayState;
  events: readonly CalendarEvent[];
  busyRef: RefObject<boolean>;
  onSubmit: (input: CreateEventInput, eventId: string | null) => Promise<CalendarEvent>;
  onSaved: (event: CalendarEvent) => void;
  calendars: readonly Calendar[];
}

function initialValues(
  state: EventOverlayState,
  events: readonly CalendarEvent[],
  calendars: readonly Calendar[],
) {
  if (state.mode === "create") {
    return {
      ...draftToForm(state.draft),
      calendarId:
        calendars.find(
          (calendar) => calendar.isDefault && ["owner", "writer"].includes(calendar.accessLevel),
        )?.id ?? "local-personal",
    };
  }

  const event = state.mode === "edit" && events.find((item) => item.id === state.eventId);

  return event ? eventToForm(event) : null;
}

export function useEventEditor({
  state,
  events,
  busyRef,
  onSubmit,
  calendars,
  onSaved,
}: UseEventEditorOptions) {
  const createSession = () => {
    const values = initialValues(state, events, calendars);

    return {
      source: state,
      eventId: state.mode === "edit" ? state.eventId : null,
      values,
      baseline: values,
      error: "",
      saving: false,
    };
  };
  const [session, setSession] = useState(createSession);
  const activeSourceRef = useRef(state);

  useLayoutEffect(() => {
    activeSourceRef.current = state;
  }, [state]);

  if (session.source !== state) {
    setSession(createSession());
  }

  const dirty =
    session.values !== null &&
    session.baseline !== null &&
    !areEventFormValuesEqual(session.values, session.baseline);

  function change(next: (values: EventFormValues) => EventFormValues) {
    setSession((current) =>
      current.values ? { ...current, values: next(current.values), error: "" } : current,
    );
  }

  function fail(error: unknown, source = session.source) {
    setSession((current) => ({
      ...current,
      ...(current.source === source
        ? { saving: false, error: errorMessage(error, "Unable to save event.") }
        : {}),
    }));
  }

  async function submit(disposition: EventSaveDisposition = "close"): Promise<boolean> {
    if (!session.values || busyRef.current || session.saving) {
      return false;
    }

    const source = session.source;
    let input: CreateEventInput;

    try {
      input = formToEvent(session.values);
    } catch (error) {
      fail(error, source);
      return false;
    }

    busyRef.current = true;

    setSession((current) => ({
      ...current,
      saving: true,
      error: "",
    }));

    let saved: CalendarEvent;

    try {
      saved = await onSubmit(input, session.eventId);
    } catch (error) {
      fail(error, source);
      return false;
    } finally {
      busyRef.current = false;
    }

    if (activeSourceRef.current !== source) {
      return false;
    }

    const persistedValues = eventToForm(saved);

    const savedValues =
      persistedValues.allDay && session.values.allDay
        ? {
            ...persistedValues,
            startTime: session.values.startTime,
            endTime: session.values.endTime,
          }
        : persistedValues;

    setSession((current) => ({
      ...current,
      eventId: saved.id,
      values: savedValues,
      baseline: savedValues,
      saving: false,
      error: "",
    }));

    if (disposition === "close") {
      onSaved(saved);
    }

    return true;
  }

  function setError(message: string) {
    setSession((current) => ({
      ...current,
      error: message,
    }));
  }

  return {
    calendars,
    mode: session.eventId ? ("edit" as const) : ("create" as const),
    eventId: session.eventId,
    values: session.values,
    error: session.error,
    saving: session.saving,
    updateField: <K extends keyof EventFormValues>(field: K, value: EventFormValues[K]) =>
      change((values) => ({ ...values, [field]: value })),
    updateStart: (date: string, time: string) =>
      change((values) => moveFormStart(values, date, time)),
    submit,
    dirty,
    setError,
  };
}
