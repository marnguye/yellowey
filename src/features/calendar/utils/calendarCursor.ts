import { addDays, addMonths } from "../../../shared/calendarDate";
import { SNAP_MINUTES } from "./timeGridConfig";
import { FULL_DAY_RANGE, snapGridMinute } from "./timeGridGeometry";
import type { TimeGridRange } from "./timeGridGeometry";

export interface CalendarCursor {
  date: Date;
  minute: number;
}

export type CursorAxis = "time" | "week";

export type CursorMotion =
  { kind: "day" | "vertical" | "month"; steps: number } | { kind: "edge"; edge: "first" | "last" };

export function getCursorMinute(date: Date): number {
  return snapGridMinute(date.getHours() * 60 + date.getMinutes(), "floor");
}

export function moveCursor(
  cursor: CalendarCursor,
  motion: CursorMotion,
  axis: CursorAxis,
  range: TimeGridRange = FULL_DAY_RANGE,
): CalendarCursor {
  if (motion.kind === "edge") {
    return axis === "time"
      ? {
          ...cursor,
          minute: motion.edge === "first" ? range.startMinute : range.endMinute - SNAP_MINUTES,
        }
      : cursor;
  }

  if (motion.kind === "day") {
    return { ...cursor, date: addDays(cursor.date, motion.steps) };
  }

  if (motion.kind === "month") {
    return { ...cursor, date: addMonths(cursor.date, motion.steps) };
  }

  return axis === "time"
    ? {
        ...cursor,
        minute: snapGridMinute(cursor.minute + motion.steps * SNAP_MINUTES, "nearest", range),
      }
    : { ...cursor, date: addDays(cursor.date, motion.steps * 7) };
}
