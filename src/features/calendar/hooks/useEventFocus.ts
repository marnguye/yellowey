import { useMemo, useState } from "react";

import type { CalendarEvent } from "../../events/event.types";
import type { CalendarCursor } from "../utils/calendarCursor";
import {
  getAdjacentEvent,
  getEventAtOrAfter,
  getEventCursor,
  sortEvents,
} from "../utils/calendarEventOrder";

interface EventFocusOptions {
  events: readonly CalendarEvent[];
  cursor: CalendarCursor;
  onReveal: (cursor: CalendarCursor) => void;
}

export function useEventFocus({ events, cursor, onReveal }: EventFocusOptions) {
  const [focusedId, setFocusedId] = useState<string | null>(null);
  const [scope, setScope] = useState(false);
  const order = useMemo(() => sortEvents(events), [events]);
  const [tracked, setTracked] = useState(order);
  const exists = focusedId !== null && order.some((event) => event.id === focusedId);

  if (tracked !== order) {
    setTracked(order);

    if (focusedId !== null && !exists) {
      const index = tracked.findIndex((event) => event.id === focusedId);
      const survivor = [...tracked.slice(index + 1), ...tracked.slice(0, index).reverse()].find(
        (event) => order.some((candidate) => candidate.id === event.id),
      );

      setFocusedId(survivor?.id ?? null);

      if (!survivor) {
        setScope(false);
      }
    }
  }

  function focus(event: CalendarEvent) {
    setFocusedId(event.id);
    onReveal(getEventCursor(event));
  }

  function step(direction: 1 | -1) {
    const next = getAdjacentEvent(order, focusedId, direction);

    if (next) {
      focus(next);
    }
  }

  function toggleScope() {
    if (scope) {
      setScope(false);
      return;
    }

    const first = focusedId
      ? order.find((event) => event.id === focusedId)
      : getEventAtOrAfter(order, cursor);

    if (first) {
      setScope(true);
      focus(first);
    }
  }

  return {
    focusedId: exists ? focusedId : null,
    scope,
    event: order.find((event) => event.id === focusedId) ?? null,
    hasEvents: order.length > 0,
    select: setFocusedId,
    next: () => step(1),
    previous: () => step(-1),
    toggleScope,
    leaveScope: () => setScope(false),
    clear: () => {
      setFocusedId(null);
      setScope(false);
    },
  };
}

export type EventFocusController = ReturnType<typeof useEventFocus>;
