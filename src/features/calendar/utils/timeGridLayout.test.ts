import { describe, expect, it } from "vitest";

import type { CalendarEvent } from "../../events/event.types";
import { layoutDayEvents } from "./timeGridLayout";

describe("layoutDayEvents", () => {
  it("clips overnight events to each day and excludes all-day events", () => {
    const date = new Date(2026, 11, 5);
    const events: CalendarEvent[] = [
      {
        id: "overnight",
        title: "Overnight",
        startsAt: new Date(2026, 11, 4, 23).toISOString(),
        endsAt: new Date(2026, 11, 5, 1).toISOString(),
      },
      {
        id: "all-day",
        title: "All day",
        allDay: true,
        startsAt: "2026-12-05",
        endsAt: "2026-12-06",
      },
    ];

    expect(layoutDayEvents(date, events)).toMatchObject([
      { event: { id: "overnight" }, startMinute: 0, endMinute: 60 },
    ]);
  });

  it("places overlapping events in separate columns", () => {
    const date = new Date(2026, 11, 5);
    const events: CalendarEvent[] = [
      {
        id: "one",
        title: "One",
        startsAt: new Date(2026, 11, 5, 9).toISOString(),
        endsAt: new Date(2026, 11, 5, 10).toISOString(),
      },
      {
        id: "two",
        title: "Two",
        startsAt: new Date(2026, 11, 5, 9, 30).toISOString(),
        endsAt: new Date(2026, 11, 5, 10, 30).toISOString(),
      },
    ];

    expect(layoutDayEvents(date, events).map((item) => item.column)).toEqual([0, 1]);
    expect(layoutDayEvents(date, events).map((item) => item.columnCount)).toEqual([2, 2]);
  });
});
