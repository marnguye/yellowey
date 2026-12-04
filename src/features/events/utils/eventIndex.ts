import type { CalendarEvent } from "../event.types";
import { getDateKey } from "../../calendar/utils/calendarDate";

export function indexEventsByDate(
  events: readonly CalendarEvent[],
): ReadonlyMap<string, CalendarEvent[]> {
  const index = new Map<string, CalendarEvent[]>();

  for (const event of events) {
    const startsAt = new Date(event.startsAt);

    if (Number.isNaN(startsAt.getTime())) {
      continue;
    }

    const key = getDateKey(startsAt);
    const existing = index.get(key);

    if (existing) {
      existing.push(event);
    } else {
      index.set(key, [event]);
    }
  }

  for (const group of index.values()) {
    group.sort((first, second) => Date.parse(first.startsAt) - Date.parse(second.startsAt));
  }

  return index;
}
