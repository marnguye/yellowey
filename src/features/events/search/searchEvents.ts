import type { SearchMatch } from "../../../app/search/search.types";
import type { CalendarEvent } from "../event.types";

import { rankSearchFields } from "../../../app/search/searchRanking";
import { tokenizeSearchQuery } from "../../../app/search/searchText";
import { calendarDateToLocalDate } from "../../../shared/calendarDate";

const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 100;

const FIELD_WEIGHT = {
  title: 4,
  location: 2,
  description: 1,
} as const;

function compareIds(left: string, right: string): number {
  if (left === right) {
    return 0;
  }

  return left < right ? -1 : 1;
}

function eventTimes(event: CalendarEvent): [number, number] {
  if (event.allDay) {
    try {
      return [
        calendarDateToLocalDate(event.startsAt).getTime(),
        calendarDateToLocalDate(event.endsAt).getTime(),
      ];
    } catch {
      return [Number.NaN, Number.NaN];
    }
  }

  return [Date.parse(event.startsAt), Date.parse(event.endsAt)];
}

function compareEventDates(left: CalendarEvent, right: CalendarEvent, now: number): number {
  const [leftStart, leftEnd] = eventTimes(left);
  const [rightStart, rightEnd] = eventTimes(right);
  const leftPast = !Number.isFinite(leftEnd) || leftEnd <= now;
  const rightPast = !Number.isFinite(rightEnd) || rightEnd <= now;

  if (leftPast !== rightPast) return leftPast ? 1 : -1;

  if (leftPast) return rightEnd - leftEnd || compareIds(left.id, right.id);

  return leftStart - rightStart || compareIds(left.id, right.id);
}

export function searchEvents(
  events: readonly CalendarEvent[],
  query: string,
  limit = DEFAULT_LIMIT,
  referenceTime = Date.now(),
): SearchMatch<CalendarEvent>[] {
  const tokens = tokenizeSearchQuery(query);

  if (tokens.length === 0 || !Number.isFinite(limit) || limit <= 0) {
    return [];
  }

  const resultLimit = Math.min(Math.floor(limit), MAX_LIMIT);

  const results: SearchMatch<CalendarEvent>[] = [];

  for (const event of events) {
    const score = rankSearchFields(
      [
        {
          value: event.title,
          weight: FIELD_WEIGHT.title,
        },
        {
          value: event.location ?? "",
          weight: FIELD_WEIGHT.location,
        },
        {
          value: event.description ?? "",
          weight: FIELD_WEIGHT.description,
        },
      ],
      tokens,
    );

    if (score !== null) {
      results.push({
        item: event,
        score,
      });
    }
  }

  return results
    .sort(
      (left, right) =>
        right.score - left.score || compareEventDates(left.item, right.item, referenceTime),
    )
    .slice(0, resultLimit);
}
