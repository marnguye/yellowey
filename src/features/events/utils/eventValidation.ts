import type { CreateEventInput } from "../event.types";

export function validateEvent(input: CreateEventInput): CreateEventInput {
  const title = input.title.trim();

  const startsAt = Date.parse(input.startsAt);
  const endsAt = Date.parse(input.endsAt);

  if (!title) {
    throw new Error("Event title is required.");
  }

  if (title.length > 200) {
    throw new Error("Event title cannot exceed 200 characters.");
  }

  if (!Number.isFinite(startsAt) || !Number.isFinite(endsAt)) {
    throw new Error("Invalid event date or time.");
  }

  if (endsAt <= startsAt) {
    throw new Error("End time must be after start time.");
  }

  return {
    title,
    startsAt: new Date(startsAt).toISOString(),
    endsAt: new Date(endsAt).toISOString(),
  };
}
