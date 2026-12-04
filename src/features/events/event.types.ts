export interface CalendarEvent {
  id: string;
  title: string;
  startsAt: string;
  endsAt: string;
}

export type CreateEventInput = Omit<CalendarEvent, "id">;

export type UpdateEventInput = CreateEventInput;
