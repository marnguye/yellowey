import { useState } from "react";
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

interface UseEventEditorOptions {
  state: EventOverlayState;
  events: readonly CalendarEvent[];
  busyRef: RefObject<boolean>;
  onSubmit: (input: CreateEventInput) => Promise<void>;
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
}: UseEventEditorOptions) {
  const createSession = () => ({
    source: state,
    values: initialValues(state, events, calendars),
    error: "",
    saving: false,
  });
  const [session, setSession] = useState(createSession);

  if (session.source !== state) {
    setSession(createSession());
  }

  function change(next: (values: EventFormValues) => EventFormValues) {
    setSession((current) =>
      current.values ? { ...current, values: next(current.values), error: "" } : current,
    );
  }

  function fail(error: unknown) {
    setSession((current) => ({
      ...current,
      saving: false,
      error: errorMessage(error, "Unable to save event."),
    }));
  }

  function submit() {
    if (!session.values || busyRef.current) {
      return;
    }

    let input: CreateEventInput;

    try {
      input = formToEvent(session.values);
    } catch (error) {
      fail(error);
      return;
    }

    busyRef.current = true;
    setSession((current) => ({ ...current, saving: true, error: "" }));

    onSubmit(input).then(
      () => {
        busyRef.current = false;
      },
      (error: unknown) => {
        busyRef.current = false;
        fail(error);
      },
    );
  }

  return {
    calendars,
    mode: state.mode === "edit" ? ("edit" as const) : ("create" as const),
    values: session.values,
    error: session.error,
    saving: session.saving,
    updateField: <K extends keyof EventFormValues>(field: K, value: EventFormValues[K]) =>
      change((values) => ({ ...values, [field]: value })),
    updateStart: (date: string, time: string) =>
      change((values) => moveFormStart(values, date, time)),
    submit,
  };
}
