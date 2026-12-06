import type { CommandRegistry } from "../../../app/commands/command.types";
import { getDateKey } from "../../../shared/calendarDate";
import type { CalendarEvent } from "../../events/event.types";
import type { EventDraft } from "../../events/eventOverlay.types";
import type { EventOverlayController } from "../../events/hooks/useEventOverlay";
import { createEventDraft } from "../../events/utils/eventForm";
import type { EventFocusController } from "../hooks/useEventFocus";
import type { useEventReschedule } from "../hooks/useEventReschedule";

interface EventCommandContext {
  overlay: EventOverlayController;
  selectedEvent: CalendarEvent | null;
  selectedDate: Date;
  minute: number;
  duration: number;
  pastedDraft: EventDraft | null;
  busy: boolean;
  copy: (event: CalendarEvent) => void;
  reschedule: ReturnType<typeof useEventReschedule>;
  focus: EventFocusController;
}

function getAnchor(event: CalendarEvent) {
  return {
    source: "calendar" as const,
    date: getDateKey(new Date(event.allDay ? `${event.startsAt}T00:00` : event.startsAt)),
  };
}

export function createEventCommands({
  overlay,
  selectedEvent,
  selectedDate,
  minute,
  duration,
  pastedDraft,
  busy,
  copy,
  reschedule,
  focus,
}: EventCommandContext): CommandRegistry {
  const { state } = overlay;
  const actionable =
    state.mode === "details" || (state.mode === "closed" && selectedEvent !== null);
  const createAtCursor = () => overlay.create(createEventDraft(selectedDate, minute, duration));

  return {
    "event.create": { label: "New event", enabled: !busy, execute: createAtCursor },
    "event.open": {
      label: "Open the selected event or create at the cursor",
      enabled: !busy,
      execute: () =>
        selectedEvent ? overlay.show(selectedEvent.id, getAnchor(selectedEvent)) : createAtCursor(),
    },
    "event.edit": {
      label: "Edit selected event",
      enabled: actionable,
      execute: () =>
        state.mode === "details"
          ? overlay.edit()
          : selectedEvent && overlay.show(selectedEvent.id, getAnchor(selectedEvent), "edit"),
    },
    "event.delete": {
      label: "Request deletion of selected event",
      enabled: actionable,
      execute: () =>
        state.mode === "details"
          ? overlay.requestDelete()
          : selectedEvent && overlay.confirmDelete(selectedEvent.id, getAnchor(selectedEvent)),
    },
    "event.copy": {
      label: "Copy selected event",
      enabled: selectedEvent !== null && !busy,
      execute: () => selectedEvent && copy(selectedEvent),
    },
    "event.paste": {
      label: "Paste event at the cursor",
      enabled: pastedDraft !== null && !busy,
      execute: () => pastedDraft && overlay.create(pastedDraft),
    },
    "event.undo": {
      label: "Undo the last reschedule",
      enabled: Boolean(reschedule.notice?.undo) && !reschedule.pending,
      execute: () => void reschedule.undo(),
    },
    "event.focus": {
      label: "Enter or leave event focus",
      enabled: !busy && (focus.scope || focus.hasEvents),
      execute: focus.toggleScope,
    },
    "event.next": { label: "Next event", enabled: focus.scope, execute: focus.next },
    "event.previous": { label: "Previous event", enabled: focus.scope, execute: focus.previous },
  };
}
