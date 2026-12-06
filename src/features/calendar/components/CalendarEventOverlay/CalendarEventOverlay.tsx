import type { ReactNode } from "react";

import { getDateKey } from "../../../../shared/calendarDate";
import { EventEditorProvider } from "../../../events/components/EventOverlay/EventEditorProvider";
import { EventOverlay } from "../../../events/components/EventOverlay/EventOverlay";
import type { CalendarEvent, CreateEventInput } from "../../../events/event.types";
import type { useCalendarEvents } from "../../../events/hooks/useCalendarEvents";
import type { EventOverlayController } from "../../../events/hooks/useEventOverlay";
import { getEventStart } from "../../../events/utils/eventRange";
import { CalendarDraftProvider } from "../CalendarDraft/CalendarDraftProvider";

interface CalendarEventOverlayProps {
  overlay: EventOverlayController;
  store: ReturnType<typeof useCalendarEvents>;
  compact: boolean;
  onSelectDate: (date: Date) => void;
  onRequestDelete: () => void;
  children: ReactNode;
}

export function CalendarEventOverlay({
  overlay,
  store,
  compact,
  onSelectDate,
  onRequestDelete,
  children,
}: CalendarEventOverlayProps) {
  function reveal(saved: CalendarEvent) {
    const date = getEventStart(saved);
    date.setHours(0, 0, 0, 0);
    onSelectDate(date);
    overlay.closeOnEvent(saved.id, getDateKey(date));
  }

  async function save(input: CreateEventInput) {
    const { state } = overlay;

    reveal(
      state.mode === "edit"
        ? await store.updateEvent(state.eventId, input)
        : await store.createEvent(input),
    );
  }

  return (
    <EventEditorProvider
      state={overlay.state}
      events={store.events}
      busyRef={overlay.busyRef}
      onSubmit={save}
    >
      <CalendarDraftProvider>{children}</CalendarDraftProvider>
      <EventOverlay
        overlay={overlay}
        events={store.events}
        compact={compact}
        onRequestDelete={onRequestDelete}
        onDelete={async (eventId) => {
          await store.deleteEvent(eventId);
          overlay.close();
        }}
      />
    </EventEditorProvider>
  );
}
