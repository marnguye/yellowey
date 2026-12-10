import type { CalendarDropTarget } from "./calendarManipulation";
import type { CalendarPointerPosition } from "./calendarGesture.types";
import { getGridMinute, readGridRange } from "./timeGridGeometry";

const SCROLL_ZONE = 48;
const SCROLL_STEP = 12;

const DROP_SELECTOR = '[data-gesture="slot"], [data-gesture="day"], [data-gesture="allday"]';

export function getDropCell(
  root: HTMLElement,
  position: CalendarPointerPosition,
): HTMLElement | null {
  const hit = document.elementFromPoint?.(position.x, position.y);
  let cell = hit?.closest<HTMLElement>(DROP_SELECTOR);

  if (!cell && hit?.closest(".month-view__event-layer, .time-grid__all-day-events")) {
    const week = hit.closest<HTMLElement>(".month-view__week, .time-grid__all-day");
    cell =
      Array.from(
        week?.querySelectorAll<HTMLElement>('[data-gesture="day"], [data-gesture="allday"]') ?? [],
      ).find((day) => {
        const bounds = day.getBoundingClientRect();
        return position.x >= bounds.left && position.x < bounds.right;
      }) ?? null;
  }

  return cell &&
    root.contains(cell) &&
    cell.closest('[data-pager-visible="true"], [data-pager-current]')
    ? cell
    : null;
}

function getColumnGridMinute(column: HTMLElement, clientY: number): number {
  const range = readGridRange(column);
  const minute = getGridMinute(column.getBoundingClientRect(), clientY, range);

  return Math.max(range.startMinute, Math.min(range.endMinute, minute));
}

export function getDropTarget(
  cell: HTMLElement | null,
  clientY: number,
): CalendarDropTarget | null {
  const date = cell?.dataset.date;
  const type = cell?.dataset.gesture;

  if (!cell || !date || (type !== "slot" && type !== "day" && type !== "allday")) {
    return null;
  }

  const minute = type === "slot" ? getColumnGridMinute(cell, clientY) : 0;

  return { type, date, minute };
}

export function getColumnMinute(root: HTMLElement, date: string, clientY: number): number | null {
  const column = root.querySelector<HTMLElement>(
    `:is([data-pager-visible="true"], [data-pager-current]) [data-gesture="slot"][data-date="${date}"]`,
  );

  return column ? getColumnGridMinute(column, clientY) : null;
}

export function getAutoScrollStep(clientY: number, top: number, bottom: number): number {
  if (clientY < top + SCROLL_ZONE) {
    return -Math.ceil(SCROLL_STEP * Math.min(1, (top + SCROLL_ZONE - clientY) / SCROLL_ZONE));
  }

  if (clientY > bottom - SCROLL_ZONE) {
    return Math.ceil(SCROLL_STEP * Math.min(1, (clientY - bottom + SCROLL_ZONE) / SCROLL_ZONE));
  }

  return 0;
}
