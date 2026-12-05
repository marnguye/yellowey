import { useLayoutEffect, useRef } from "react";

import type { CalendarEvent, CreateEventInput, UpdateEventInput } from "../../event.types";

import type { EventInspectorState } from "../../eventInspector.types";

import { draftToForm, eventToForm } from "../../utils/eventForm";

import { EventInspectorForm } from "./EventInspectorForm";
import { EventInspectorDetails } from "./EventInspectorDetails";

interface EventInspectorProps {
  state: Exclude<EventInspectorState, { mode: "closed" }>;

  event: CalendarEvent | null;

  onClose: () => void;
  onEdit: () => void;
  onCancelEdit: () => void;
  onRequestDelete: () => void;
  onCancelDelete: () => void;

  onCreate: (input: CreateEventInput) => Promise<void>;

  onUpdate: (id: string, input: UpdateEventInput) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}

export function EventInspector({
  state,
  event,
  onClose,
  onEdit,
  onCancelEdit,
  onRequestDelete,
  onCancelDelete,
  onCreate,
  onUpdate,
  onDelete,
}: EventInspectorProps) {
  const inspectorRef = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    const previousFocus = document.activeElement;
    const inspectorElement = inspectorRef.current;

    return () => {
      if (
        previousFocus instanceof HTMLElement &&
        previousFocus.isConnected &&
        previousFocus !== document.body &&
        previousFocus !== document.documentElement &&
        !inspectorElement?.contains(previousFocus)
      ) {
        previousFocus.focus({
          preventScroll: true,
        });
      } else {
        document
          .querySelector<HTMLButtonElement>('[data-focus-fallback][aria-pressed="true"]')
          ?.focus({ preventScroll: true });
      }
    };
  }, []);

  useLayoutEffect(() => {
    if (state.mode === "details") {
      inspectorRef.current?.focus({
        preventScroll: true,
      });
    }
  }, [state.mode]);

  return (
    <section
      ref={inspectorRef}
      className="flex min-h-0 min-w-0 w-full flex-1 flex-col bg-surface text-primary"
      aria-labelledby="event-inspector-title"
      tabIndex={-1}
    >
      {state.mode === "create" ? (
        <EventInspectorForm
          key="create"
          mode="create"
          initialValues={draftToForm(state.draft)}
          onSubmit={onCreate}
          onCancel={onClose}
        />
      ) : event && state.mode === "edit" ? (
        <EventInspectorForm
          key={`edit-${event.id}`}
          mode="edit"
          initialValues={eventToForm(event)}
          onSubmit={(input) => onUpdate(event.id, input)}
          onCancel={onCancelEdit}
        />
      ) : event && state.mode === "details" ? (
        <EventInspectorDetails
          key={event.id}
          event={event}
          confirmDelete={state.deleteConfirmation ?? false}
          onEdit={onEdit}
          onClose={onClose}
          onRequestDelete={onRequestDelete}
          onCancelDelete={onCancelDelete}
          onDelete={() => onDelete(event.id)}
        />
      ) : (
        <div className="flex flex-1 flex-col items-center justify-center gap-2 p-4 text-sm text-secondary">
          <h2 id="event-inspector-title">Event unavailable</h2>

          <button type="button" className="cursor-pointer text-primary underline" onClick={onClose}>
            Close inspector
          </button>
        </div>
      )}
    </section>
  );
}
