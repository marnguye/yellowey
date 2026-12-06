import { describe, expect, it } from "vitest";

import {
  addDays,
  addMonths,
  calendarDateToLocalDate,
  getDateKey,
  getMonthDays,
  getMonthGridDays,
  isSameDay,
  isSameMonth,
  startOfWeek,
} from "./calendarDate";

describe("calendar date utilities", () => {
  it("moves across month boundaries", () => {
    expect(addDays(new Date(2026, 11, 31), 1)).toEqual(new Date(2027, 0, 1));
  });

  it("clamps dates to the last day of the target month", () => {
    expect(addMonths(new Date(2026, 0, 31), 1)).toEqual(new Date(2026, 1, 28));
  });

  it("handles leap years", () => {
    expect(addMonths(new Date(2028, 0, 31), 1)).toEqual(new Date(2028, 1, 29));
  });

  it("starts the week on Monday", () => {
    expect(startOfWeek(new Date(2026, 11, 4))).toEqual(new Date(2026, 10, 30));
  });

  it("returns a stable six-week month grid", () => {
    const days = getMonthDays(new Date(2026, 11, 4));

    expect(days).toHaveLength(42);
    expect(days[0]).toEqual(new Date(2026, 10, 30));
    expect(days[41]).toEqual(new Date(2027, 0, 10));
  });

  it("compares calendar days independently of time", () => {
    expect(isSameDay(new Date(2026, 11, 4, 8), new Date(2026, 11, 4, 18))).toBe(true);
  });

  it("distinguishes months across years", () => {
    expect(isSameMonth(new Date(2026, 11, 4), new Date(2027, 11, 4))).toBe(false);
  });

  it("returns five weeks for December 2026", () => {
    const days = getMonthGridDays(new Date(2026, 11, 4));

    expect(days).toHaveLength(35);

    expect(days[0]).toEqual(new Date(2026, 10, 30));

    expect(days[34]).toEqual(new Date(2027, 0, 3));
  });

  it("supports months spanning six calendar weeks", () => {
    const days = getMonthGridDays(new Date(2026, 7, 1));

    expect(days).toHaveLength(42);
  });

  it("supports months spanning four calendar weeks", () => {
    const days = getMonthGridDays(new Date(2027, 1, 1));

    expect(days).toHaveLength(28);
  });

  it("generates local calendar date keys", () => {
    expect(getDateKey(new Date(2026, 11, 4))).toBe("2026-12-04");
  });

  it("preserves four-digit dates before year 100", () => {
    expect(getDateKey(calendarDateToLocalDate("0099-02-28"))).toBe("0099-02-28");
  });

  it("starts weeks on Monday by default and on Sunday on request", () => {
    const sunday = new Date(2026, 11, 6);
    const wednesday = new Date(2026, 11, 9);

    expect(getDateKey(startOfWeek(sunday))).toBe("2026-11-30");
    expect(getDateKey(startOfWeek(sunday, 0))).toBe("2026-12-06");
    expect(getDateKey(startOfWeek(wednesday, 0))).toBe("2026-12-06");
    expect(getDateKey(startOfWeek(wednesday, 1))).toBe("2026-12-07");
    expect(getDateKey(startOfWeek(new Date(2026, 11, 5), 0))).toBe("2026-11-29");
  });

  it("builds month grids aligned to the chosen first weekday", () => {
    const monday = getMonthGridDays(new Date(2026, 11, 1), 1);
    const sunday = getMonthGridDays(new Date(2026, 11, 1), 0);

    expect(monday[0].getDay()).toBe(1);
    expect(sunday[0].getDay()).toBe(0);
    expect(getDateKey(sunday[0])).toBe("2026-11-29");
    expect(sunday).toHaveLength(35);
    expect(getMonthDays(new Date(2026, 11, 1), 0)[0].getDay()).toBe(0);
    expect(getMonthDays(new Date(2026, 11, 1), 0)).toHaveLength(42);
  });
});
