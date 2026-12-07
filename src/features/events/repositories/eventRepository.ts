import type { CalendarEvent, CreateEventInput, UpdateEventInput } from "../event.types";

export interface EventRepository {
  subscribe?: (onChange: () => void) => Promise<() => void>;
  list: () => Promise<CalendarEvent[]>;
  create: (input: CreateEventInput) => Promise<CalendarEvent>;
  update: (id: string, input: UpdateEventInput) => Promise<CalendarEvent>;
  delete: (id: string) => Promise<void>;
}
