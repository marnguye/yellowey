import { describe, expect, it } from "vitest";

import { addDays, startOfWeek } from "./calendarDate";
import { getIsoWeek } from "./isoWeek";

describe("getIsoWeek", () => {
  it.each([
    [new Date(2027, 0, 1), { week: 53, weekYear: 2026 }],
    [new Date(2027, 0, 4), { week: 1, weekYear: 2027 }],
    [new Date(2020, 11, 31), { week: 53, weekYear: 2020 }],
    [new Date(2021, 0, 1), { week: 53, weekYear: 2020 }],
  ])("returns ISO week and year for %s", (date, expected) => {
    expect(getIsoWeek(date)).toEqual(expected);
  });

  it("keeps ISO week independent from display week start", () => {
    const sundayRowMonday = addDays(startOfWeek(new Date(2027, 0, 3), 0), 1);
    expect(getIsoWeek(sundayRowMonday)).toEqual({ week: 1, weekYear: 2027 });
  });
});
