import { EventInspector } from "../../../events/components/EventInspector/EventInspector";
import type { CalendarEvent } from "../../../events/event.types";
import type { useCalendarEvents } from "../../../events/hooks/useCalendarEvents";
import type { useEventInspector } from "../../../events/hooks/useEventInspector";
import { getEventStart } from "../../../events/utils/eventRange";

interface CalendarInspectorProps {
  state: Parameters<typeof EventInspector>[0]["state"];
  inspector: ReturnType<typeof useEventInspector>;
  store: ReturnType<typeof useCalendarEvents>;
  event: CalendarEvent | null;
  compact: boolean;
  onSelectDate: (date: Date) => void;
  onRequestDelete: () => void;
}

export function CalendarInspector({
  state,
  inspector,
  store,
  event,
  compact,
  onSelectDate,
  onRequestDelete,
}: CalendarInspectorProps) {
  function reveal(saved: CalendarEvent) {
    const date = getEventStart(saved);
    date.setHours(0, 0, 0, 0);
    onSelectDate(date);

    if (!compact) {
      inspector.show(saved.id);
      return;
    }

    inspector.close();
    requestAnimationFrame(() => {
      document.querySelector(`[data-event-id="${saved.id}"]`)?.scrollIntoView?.({
        block: "nearest",
      });
    });
  }

  return (
    <EventInspector
      state={state}
      event={event}
      onClose={inspector.close}
      onEdit={inspector.edit}
      onCancelEdit={inspector.cancelEdit}
      onRequestDelete={onRequestDelete}
      onCancelDelete={inspector.cancelDelete}
      onCreate={async (input) => reveal(await store.createEvent(input))}
      onUpdate={async (id, input) => reveal(await store.updateEvent(id, input))}
      onDelete={async (id) => {
        await store.deleteEvent(id);
        inspector.closeEvent(id);
      }}
    />
  );
}
