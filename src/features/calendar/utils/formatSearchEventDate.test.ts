import { describe, expect, it } from "vitest";
import type { CalendarEvent } from "../../events/event.types";
import { formatLocalDate } from "../../../shared/dateFormat";
import { formatSearchEventDate } from "./formatSearchEventDate";

const event: CalendarEvent = {
  id: "event-1",
  title: "Search event",
  startsAt: "2027-01-03T00:30:00.000Z",
  endsAt: "2027-01-03T01:15:00.000Z",
};

describe("formatSearchEventDate", () => {
  it("keeps all-day values as date-only and treats the end as exclusive", () => {
    expect(
      formatSearchEventDate(
        { ...event, allDay: true, startsAt: "2026-03-29", endsAt: "2026-03-30" },
        "DD.MM.YYYY",
        "24h",
      ),
    ).toBe("29.03.2026 · All day");
    expect(
      formatSearchEventDate(
        { ...event, allDay: true, startsAt: "2026-03-29", endsAt: "2026-04-01" },
        "YYYY-MM-DD",
        "24h",
      ),
    ).toBe("2026-03-29 – 2026-03-31 · All day");
  });

  it("shows timed date and clock range in local time", () => {
    const formatted = formatSearchEventDate(event, "DD.MM.YYYY", "12h");

    expect(formatted).toContain(formatLocalDate(new Date(event.startsAt), "DD.MM.YYYY"));
    expect(formatted).toContain("–");
  });

  it("handles malformed event dates without throwing", () => {
    expect(formatSearchEventDate({ ...event, startsAt: "invalid" }, "DD.MM.YYYY", "24h")).toBe(
      "Date unavailable",
    );
  });
});
