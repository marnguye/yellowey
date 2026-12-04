import { useCallback, useState } from "react";

import type { CalendarEvent, CreateEventInput, UpdateEventInput } from "../event.types";

import { validateEvent } from "../utils/eventValidation";

export function useCalendarEvents() {
  const [events, setEvents] = useState<CalendarEvent[]>([]);

  const createEvent = useCallback((input: CreateEventInput): CalendarEvent => {
    const validated = validateEvent(input);

    const event: CalendarEvent = {
      ...validated,
      id: crypto.randomUUID(),
    };

    setEvents((current) => [...current, event]);

    return event;
  }, []);

  const updateEvent = useCallback((id: string, input: UpdateEventInput) => {
    const validated = validateEvent(input);

    setEvents((current) =>
      current.map((event) =>
        event.id === id
          ? {
              ...event,
              ...validated,
            }
          : event,
      ),
    );
  }, []);

  const deleteEvent = useCallback((id: string) => {
    setEvents((current) => current.filter((event) => event.id !== id));
  }, []);

  return {
    events,
    createEvent,
    updateEvent,
    deleteEvent,
  };
}
