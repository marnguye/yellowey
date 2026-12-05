import { describe, expect, it, vi } from "vitest";

import { isCalendarDate } from "../../../shared/calendarDate";
import { addCalendarDays, isIsoTimestamp, localDateTimeToIso } from "./eventDate";

describe("event date utilities", () => {
  it("validates calendar dates and advances exclusive end boundaries", () => {
    expect(isCalendarDate("2024-02-29")).toBe(true);
    expect(isCalendarDate("2026-02-29")).toBe(false);
    expect(addCalendarDays("2026-12-04", 1)).toBe("2026-12-05");
  });

  it("accepts strict ISO timestamps and rejects normalized or malformed values", () => {
    expect(isIsoTimestamp("2026-12-04T09:00:00.000Z")).toBe(true);
    expect(isIsoTimestamp("2026-02-30T09:00:00Z")).toBe(false);
    expect(isIsoTimestamp("Dec 4 2026 9am")).toBe(false);
    expect(isIsoTimestamp("2026-12-04T25:00:00Z")).toBe(false);
    expect(isIsoTimestamp("2026-12-04T09:00:00+14:01")).toBe(false);
  });

  it("does not silently normalize nonexistent or ambiguous local times", () => {
    vi.stubEnv("TZ", "Europe/Prague");

    try {
      expect(() => localDateTimeToIso("2026-03-29", "02:30")).toThrow(/does not exist/);
      expect(() => localDateTimeToIso("2026-10-25", "02:30")).toThrow(/occurs twice/);
      expect(localDateTimeToIso("2026-03-29", "03:30")).toMatch(/^2026-03-29T01:30:00/);
    } finally {
      vi.unstubAllEnvs();
    }
  });
});
