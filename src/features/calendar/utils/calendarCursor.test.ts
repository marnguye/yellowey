import { describe, expect, it } from "vitest";

import { getDateKey } from "../../../shared/calendarDate";
import { getCursorMinute, moveCursor } from "./calendarCursor";

const start = { date: new Date(2026, 11, 30), minute: 540 };
const key = (cursor: { date: Date }) => getDateKey(cursor.date);

describe("moveCursor", () => {
  it("moves by days across a year boundary", () => {
    expect(key(moveCursor(start, { kind: "day", steps: 3 }, "time"))).toBe("2027-01-02");
    expect(key(moveCursor(start, { kind: "day", steps: -30 }, "time"))).toBe("2026-11-30");
  });

  it("moves by 15-minute slots and clamps inside the day", () => {
    expect(moveCursor(start, { kind: "vertical", steps: 4 }, "time").minute).toBe(600);
    expect(moveCursor(start, { kind: "vertical", steps: -999 }, "time").minute).toBe(0);
    expect(moveCursor(start, { kind: "vertical", steps: 999 }, "time").minute).toBe(1425);
  });

  it("moves by weeks when there are no time slots", () => {
    const moved = moveCursor(start, { kind: "vertical", steps: 2 }, "week");

    expect(key(moved)).toBe("2027-01-13");
    expect(moved.minute).toBe(540);
  });

  it("jumps to the first and last slot and ignores them without time slots", () => {
    expect(moveCursor(start, { kind: "edge", edge: "first" }, "time").minute).toBe(0);
    expect(moveCursor(start, { kind: "edge", edge: "last" }, "time").minute).toBe(1425);
    expect(moveCursor(start, { kind: "edge", edge: "last" }, "week")).toBe(start);
  });

  it("moves by months and clamps the day", () => {
    const january = { date: new Date(2027, 0, 31), minute: 0 };

    expect(key(moveCursor(january, { kind: "month", steps: 1 }, "time"))).toBe("2027-02-28");
    expect(key(moveCursor(january, { kind: "month", steps: -2 }, "time"))).toBe("2026-11-30");
  });

  it("snaps the current time down to a slot", () => {
    expect(getCursorMinute(new Date(2026, 11, 6, 13, 44))).toBe(13 * 60 + 30);
  });
});
