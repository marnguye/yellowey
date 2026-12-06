import { describe, expect, it } from "vitest";

import type { CalendarEvent } from "../event.types";
import { localDateTimeToIso } from "./eventDate";
import { getEventDurationMinutes, moveTimedEvent } from "./eventMove";

const event: CalendarEvent = {
  id: "event-1",
  title: "Design review",
  description: "Review calendar UI",
  location: "Office",
  allDay: false,
  startsAt: localDateTimeToIso("2026-12-07", "09:30"),
  endsAt: localDateTimeToIso("2026-12-07", "11:00"),
};

describe("moveTimedEvent", () => {
  it("moves an event to another day and time", () => {
    const moved = moveTimedEvent(event, "2026-12-08", 645);

    expect(moved.startsAt).toBe(localDateTimeToIso("2026-12-08", "10:45"));

    expect(moved.endsAt).toBe(localDateTimeToIso("2026-12-08", "12:15"));
  });

  it("preserves event content and duration", () => {
    const moved = moveTimedEvent(event, "2026-12-08", 600);

    expect(moved).toMatchObject({
      title: event.title,
      description: event.description,
      location: event.location,
      allDay: false,
    });

    expect(getEventDurationMinutes(moved)).toBe(90);
  });

  it("supports events extending into the next day", () => {
    const moved = moveTimedEvent(event, "2026-12-08", 1410);

    expect(moved.endsAt).toBe(localDateTimeToIso("2026-12-09", "01:00"));
  });

  it.each([-15, 1440, 1500, 15.5, NaN])("rejects invalid target minute %s", (minute) => {
    expect(() => moveTimedEvent(event, "2026-12-08", minute)).toThrow();
  });

  it("rejects all-day events", () => {
    expect(() =>
      moveTimedEvent(
        {
          ...event,
          allDay: true,
          startsAt: "2026-12-07",
          endsAt: "2026-12-08",
        },
        "2026-12-08",
        600,
      ),
    ).toThrow();
  });

  it("rejects invalid target dates", () => {
    expect(() => moveTimedEvent(event, "2026-02-30", 600)).toThrow();
  });

  it("does not mutate the original event", () => {
    const original = { ...event };

    moveTimedEvent(event, "2026-12-08", 600);

    expect(event).toEqual(original);
  });
});
