import { useCallback, useState } from "react";

import type { CalendarEvent } from "../event.types";

export function useEventSelection(events: readonly CalendarEvent[]) {
  const [selectionId, setSelectionId] = useState<string | null>(null);

  const selectedEvent = events.find((event) => event.id === selectionId) ?? null;

  const selectEvent = useCallback((id: string) => {
    setSelectionId(id);
  }, []);

  const clearSelection = useCallback(() => {
    setSelectionId(null);
  }, []);

  return {
    selectedEvent,
    selectedEventId: selectedEvent?.id ?? null,
    selectEvent,
    clearSelection,
  };
}
