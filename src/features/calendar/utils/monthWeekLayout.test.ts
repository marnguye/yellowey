import { beforeEach, describe, expect, it } from "vitest";

import { addDays, getDateKey } from "../../../shared/calendarDate";
import type { CalendarEvent } from "../../events/event.types";
import { getMonthWeekLayout } from "./monthWeekLayout";
import { calendarDaysBetween } from "../../events/utils/eventDate";

const week = Array.from({ length: 7 }, (_, index) => {
  const date = addDays(new Date(2026, 11, 7), index);
  return { date, events: [] as CalendarEvent[] };
});

function event(id: string, start: string, end: string): CalendarEvent {
  return { id, title: id, allDay: true, startsAt: start, endsAt: end };
}

function addRange(id: string, start: string, endExclusive: string) {
  const first = calendarDaysBetween("2026-12-07", start);
  const last = calendarDaysBetween("2026-12-07", endExclusive);
  for (let index = first; index < last; index += 1) {
    week[index].events.push(event(id, start, endExclusive));
  }
}

describe("getMonthWeekLayout", () => {
  beforeEach(() => week.forEach((day) => (day.events.length = 0)));

  it("keeps spanning events in separate lanes and shares lanes after they end", () => {
    addRange("long", "2026-12-07", "2026-12-11");
    addRange("overlap", "2026-12-08", "2026-12-10");
    addRange("adjacent", "2026-12-11", "2026-12-13");

    const layout = getMonthWeekLayout(week);

    expect(
      layout.events.map(({ event: item, startColumn, endColumn, lane }) => [
        item.id,
        startColumn,
        endColumn,
        lane,
      ]),
    ).toEqual([
      ["long", 0, 4, 0],
      ["overlap", 1, 3, 1],
      ["adjacent", 4, 6, 0],
    ]);
  });

  it("counts hidden events per day and reserves the draft lane", () => {
    for (let index = 0; index < 4; index += 1) {
      addRange(`event-${index}`, "2026-12-09", "2026-12-10");
    }

    const layout = getMonthWeekLayout(week, {
      kind: "all-day",
      startDate: "2026-12-09",
      endDateExclusive: "2026-12-11",
    });

    expect(layout.draftLane).toBe(0);
    expect(layout.events.every(({ lane }) => lane > 0)).toBe(true);
    expect(layout.hiddenCounts).toEqual([0, 0, 2, 0, 0, 0, 0]);
    expect(getDateKey(week[2].date)).toBe("2026-12-09");
  });
});
