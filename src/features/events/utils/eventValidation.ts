import type { CreateEventInput } from "../event.types";

import { isCalendarDate } from "../../../shared/calendarDate";
import { isIsoTimestamp } from "./eventDate";

export const EVENT_LIMITS = {
  title: 200,
  location: 500,
  description: 10_000,
} as const;

export function validateEvent(input: CreateEventInput): CreateEventInput {
  const title = input.title.trim();

  const location = input.location?.trim() ?? "";
  const description = input.description?.trim() ?? "";

  if (!title) {
    throw new Error("Event title is required.");
  }

  if (title.length > EVENT_LIMITS.title) {
    throw new Error("Event title cannot exceed 200 characters.");
  }

  if (location.length > EVENT_LIMITS.location) {
    throw new Error("Location cannot exceed 500 characters.");
  }

  if (description.length > EVENT_LIMITS.description) {
    throw new Error("Description cannot exceed 10000 characters.");
  }

  const content = {
    title,
    ...(location ? { location } : {}),
    ...(description ? { description } : {}),
  };

  if (input.allDay) {
    if (!isCalendarDate(input.startsAt) || !isCalendarDate(input.endsAt)) {
      throw new Error("Invalid calendar date.");
    }

    if (input.endsAt <= input.startsAt) {
      throw new Error("End date must be after start date.");
    }

    return {
      calendarId: input.calendarId,
      ...content,
      allDay: true,
      startsAt: input.startsAt,
      endsAt: input.endsAt,
    };
  }

  if (!isIsoTimestamp(input.startsAt) || !isIsoTimestamp(input.endsAt)) {
    throw new Error("Invalid event date or time.");
  }

  const startsAt = Date.parse(input.startsAt);
  const endsAt = Date.parse(input.endsAt);

  if (endsAt <= startsAt) {
    throw new Error("End time must be after start time.");
  }

  return {
    calendarId: input.calendarId,
    ...content,
    startsAt: new Date(startsAt).toISOString(),
    endsAt: new Date(endsAt).toISOString(),
  };
}
