import { describe, expect, it } from "vitest";

import type { CalendarEvent } from "../../events/event.types";
import { countEventsOutsideVisibleHours, layoutDayEvents } from "./timeGridLayout";

const workingHours = { startMinute: 480, endMinute: 1200 };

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

  it("keeps hidden events out of visible overlap layout", () => {
    const date = new Date(2026, 11, 5);
    const events: CalendarEvent[] = [
      {
        id: "hidden",
        title: "Hidden",
        startsAt: new Date(2026, 11, 5, 6).toISOString(),
        endsAt: new Date(2026, 11, 5, 7).toISOString(),
      },
      {
        id: "partial",
        title: "Partial",
        startsAt: new Date(2026, 11, 5, 7, 30).toISOString(),
        endsAt: new Date(2026, 11, 5, 9).toISOString(),
      },
      {
        id: "visible",
        title: "Visible",
        startsAt: new Date(2026, 11, 5, 8, 30).toISOString(),
        endsAt: new Date(2026, 11, 5, 10).toISOString(),
      },
    ];

    expect(layoutDayEvents(date, events, workingHours)).toMatchObject([
      { event: { id: "partial" }, startMinute: 450, column: 0, columnCount: 2 },
      { event: { id: "visible" }, startMinute: 510, column: 1, columnCount: 2 },
    ]);
  });

  it("counts hidden overnight and multi-day events once across displayed days", () => {
    const days = [new Date(2026, 11, 5), new Date(2026, 11, 6), new Date(2026, 11, 7)];
    const events: CalendarEvent[] = [
      {
        id: "overnight",
        title: "Overnight",
        startsAt: new Date(2026, 11, 5, 19).toISOString(),
        endsAt: new Date(2026, 11, 6, 9).toISOString(),
      },
      {
        id: "multi-day",
        title: "Multi-day",
        startsAt: new Date(2026, 11, 5, 9).toISOString(),
        endsAt: new Date(2026, 11, 7, 10).toISOString(),
      },
      {
        id: "all-day",
        title: "All day",
        allDay: true,
        startsAt: "2026-12-05",
        endsAt: "2026-12-06",
      },
    ];

    expect(countEventsOutsideVisibleHours(days, events, workingHours)).toBe(2);
  });
});
