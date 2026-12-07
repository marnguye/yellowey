import { describe, expect, it } from "vitest";

import { formatLastSync, formatLastSyncTimestamp } from "./formatLastSync";

const now = new Date(2026, 11, 7, 18, 30);

function timestamp(day: number, hour: number, minute: number) {
  return new Date(2026, 11, day, hour, minute).toISOString();
}

describe("formatLastSync", () => {
  it("formats timestamps from today", () => {
    expect(formatLastSync(timestamp(7, 15, 48), "DD.MM.YYYY", "24h", now)).toBe("today at 15:48");
  });

  it("formats timestamps from yesterday", () => {
    expect(formatLastSync(timestamp(6, 9, 15), "DD.MM.YYYY", "24h", now)).toBe(
      "yesterday at 09:15",
    );
  });

  it("formats older timestamps using the configured date format", () => {
    expect(formatLastSync(timestamp(5, 15, 48), "DD.MM.YYYY", "24h", now)).toBe(
      "05.12.2026, 15:48",
    );
  });

  it("supports ISO date formatting", () => {
    expect(formatLastSync(timestamp(5, 15, 48), "YYYY-MM-DD", "24h", now)).toBe(
      "2026-12-05, 15:48",
    );
  });

  it("supports twelve-hour time formatting", () => {
    expect(formatLastSync(timestamp(7, 15, 48), "DD.MM.YYYY", "12h", now)).toBe("today at 3:48 PM");
  });

  it("handles invalid timestamps", () => {
    expect(formatLastSync("invalid", "DD.MM.YYYY", "24h", now)).toBe("Unknown");
  });
});

describe("formatLastSyncTimestamp", () => {
  it("returns an absolute timestamp", () => {
    expect(formatLastSyncTimestamp(timestamp(7, 15, 48), "DD.MM.YYYY", "24h")).toBe(
      "07.12.2026, 15:48",
    );
  });

  it("handles invalid timestamps", () => {
    expect(formatLastSyncTimestamp("invalid", "DD.MM.YYYY", "24h")).toBe("Unknown");
  });
});
