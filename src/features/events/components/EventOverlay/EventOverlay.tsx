import { useEffect } from "react";

import type { CalendarEvent } from "../../event.types";
import type { Calendar } from "../../../calendars/calendar.types";
import type { EventOverlayController } from "../../hooks/useEventOverlay";
import { EventDetails } from "./EventDetails";
import { EventEditor } from "./EventEditor";
import { EventPopover } from "./EventPopover";
import { EventSheet } from "./EventSheet";

interface EventOverlayProps {
  overlay: EventOverlayController;
  events: readonly CalendarEvent[];
  calendars: readonly Calendar[];
  compact: boolean;
  onRequestDelete: () => void;
  onDelete: (eventId: string) => Promise<void>;
}

export function EventOverlay({
  overlay,
  events,
  calendars,
  compact,
  onRequestDelete,
  onDelete,
}: EventOverlayProps) {
  const { state, restoreRef, busyRef, dismiss } = overlay;
  const event = "eventId" in state ? events.find((item) => item.id === state.eventId) : undefined;
  const open = state.mode === "create" || (state.mode !== "closed" && event) ? state : null;
  const Surface = compact ? EventSheet : EventPopover;

  useEffect(() => {
    if (open) {
      restoreRef.current = open;
    }
  }, [open, restoreRef]);

  return (
    <Surface state={open} restoreRef={restoreRef} onDismiss={dismiss} onEscape={overlay.escape}>
      {open?.mode === "details" && event ? (
        <EventDetails
          key={event.id}
          event={event}
          calendars={calendars}
          busyRef={busyRef}
          confirmDelete={open.deleteConfirmation ?? false}
          onEdit={overlay.edit}
          onClose={dismiss}
          onRequestDelete={onRequestDelete}
          onCancelDelete={overlay.cancelDelete}
          onDelete={() => onDelete(event.id)}
        />
      ) : (
        <EventEditor key={open && "eventId" in open ? open.eventId : "create"} onCancel={dismiss} />
      )}
    </Surface>
  );
}
