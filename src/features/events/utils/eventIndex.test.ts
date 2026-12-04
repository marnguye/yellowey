import { describe, expect, it } from "vitest";

import type { CalendarEvent } from "../event.types";
import { indexEventsByDate } from "./eventIndex";

describe("indexEventsByDate", () => {
  it("groups and sorts events by local date", () => {
    const events: CalendarEvent[] = [
      {
        id: "2",
        title: "Afternoon meeting",
        startsAt: new Date(2026, 11, 4, 14).toISOString(),
        endsAt: new Date(2026, 11, 4, 15).toISOString(),
      },
      {
        id: "1",
        title: "Morning meeting",
        startsAt: new Date(2026, 11, 4, 9).toISOString(),
        endsAt: new Date(2026, 11, 4, 10).toISOString(),
      },
    ];

    const index = indexEventsByDate(events);

    expect(index.get("2026-12-04")?.map((event) => event.id)).toEqual(["1", "2"]);
  });

  it("returns an empty index without events", () => {
    expect(indexEventsByDate([]).size).toBe(0);
  });
});
