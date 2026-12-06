import type { CalendarDropTarget } from "./calendarManipulation";
import type { CalendarPointerPosition } from "./calendarGesture.types";
import { getGridMinute } from "./timeGridGeometry";

const SCROLL_ZONE = 48;
const SCROLL_STEP = 12;

const DROP_SELECTOR = '[data-gesture="slot"], [data-gesture="day"], [data-gesture="allday"]';

export function getDropCell(
  root: HTMLElement,
  position: CalendarPointerPosition,
): HTMLElement | null {
  const cell = document
    .elementFromPoint?.(position.x, position.y)
    ?.closest<HTMLElement>(DROP_SELECTOR);

  return cell && root.contains(cell) && cell.closest("[data-pager-current]") ? cell : null;
}

export function getDropTarget(
  cell: HTMLElement | null,
  clientY: number,
): CalendarDropTarget | null {
  const date = cell?.dataset.date;

  if (!cell || !date) {
    return null;
  }

  const type = cell.dataset.gesture as CalendarDropTarget["type"];
  const minute = type === "slot" ? getGridMinute(cell.getBoundingClientRect(), clientY) : 0;

  return { type, date, minute };
}

export function getColumnMinute(root: HTMLElement, date: string, clientY: number): number | null {
  const column = root.querySelector<HTMLElement>(
    `[data-pager-current] [data-gesture="slot"][data-date="${date}"]`,
  );

  return column ? getGridMinute(column.getBoundingClientRect(), clientY) : null;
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
