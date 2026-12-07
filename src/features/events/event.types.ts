interface EventContent {
  calendarId?: string;
  title: string;
  description?: string;
  location?: string;
}

export interface TimedEventInput extends EventContent {
  allDay?: false;
  startsAt: string;
  endsAt: string;
}

export interface AllDayEventInput extends EventContent {
  allDay: true;
  startsAt: string;
  endsAt: string;
}

export type CreateEventInput = TimedEventInput | AllDayEventInput;

export type UpdateEventInput = CreateEventInput;

export type CalendarEvent = CreateEventInput & {
  id: string;
  calendarId?: string;
};
