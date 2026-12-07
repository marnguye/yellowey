import { formatCalendarDate, formatLocalDate, parseFormattedDate } from "./dateFormat";
import { expect, it } from "vitest";

it("formats and parses both numeric date formats", () => {
  expect(formatCalendarDate("2026-12-07", "DD.MM.YYYY")).toBe("07.12.2026");
  expect(formatCalendarDate("2026-12-07", "YYYY-MM-DD")).toBe("2026-12-07");
  expect(parseFormattedDate("29.02.2024", "DD.MM.YYYY")).toBe("2024-02-29");
  expect(parseFormattedDate("29.02.2025", "DD.MM.YYYY")).toBeNull();
  expect(parseFormattedDate("31.04.2026", "DD.MM.YYYY")).toBeNull();
  expect(parseFormattedDate("2026-13-01", "YYYY-MM-DD")).toBeNull();
});

it("formats date-only values without timezone conversion", () => {
  expect(formatCalendarDate("2026-03-29", "DD.MM.YYYY")).toBe("29.03.2026");
  expect(formatLocalDate(new Date(2026, 2, 29), "DD.MM.YYYY")).toBe("29.03.2026");
});

it("rejects invalid date-only values", () => {
  expect(() => formatCalendarDate("2026-02-29", "DD.MM.YYYY")).toThrow("Invalid calendar date.");
});
