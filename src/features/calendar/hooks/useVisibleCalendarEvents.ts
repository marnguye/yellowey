import { useMemo } from "react";
import type { useCalendarEvents } from "../../events/hooks/useCalendarEvents";

export function useVisibleCalendarEvents(
  store: ReturnType<typeof useCalendarEvents>,
  visibleCalendarIds: ReadonlySet<string>,
) {
  const events = useMemo(
    () =>
      store.events.filter((event) => visibleCalendarIds.has(event.calendarId ?? "local-personal")),
    [store.events, visibleCalendarIds],
  );
  const visibleStore = useMemo(
    () => ({
      events,
      loadState: store.loadState,
      subscriptionError: store.subscriptionError,
      retry: store.retry,
      createEvent: store.createEvent,
      updateEvent: store.updateEvent,
      deleteEvent: store.deleteEvent,
      isBusy: store.isBusy,
    }),
    [
      events,
      store.loadState,
      store.subscriptionError,
      store.retry,
      store.createEvent,
      store.updateEvent,
      store.deleteEvent,
      store.isBusy,
    ],
  );
  return { events, store: visibleStore };
}
