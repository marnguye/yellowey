import { MINUTES_PER_DAY, SNAP_MINUTES } from "./timeGridConfig";

type GridBounds = Pick<DOMRect, "top" | "height">;

export function getGridMinute(bounds: GridBounds, clientY: number): number {
  if (
    !Number.isFinite(clientY) ||
    !Number.isFinite(bounds.top) ||
    !Number.isFinite(bounds.height) ||
    bounds.height <= 0
  ) {
    return 0;
  }

  return ((clientY - bounds.top) / bounds.height) * MINUTES_PER_DAY;
}

export function snapGridMinute(minute: number, mode: "floor" | "nearest" = "nearest"): number {
  const round = mode === "floor" ? Math.floor : Math.round;

  const snapped = round(minute / SNAP_MINUTES) * SNAP_MINUTES;

  return Math.max(0, Math.min(MINUTES_PER_DAY - SNAP_MINUTES, snapped));
}

export function getSlotMinute(column: HTMLElement, clientY: number): number {
  return snapGridMinute(getGridMinute(column.getBoundingClientRect(), clientY), "floor");
}

export function getGridPercent(minutes: number): string {
  return `${(minutes / MINUTES_PER_DAY) * 100}%`;
}
