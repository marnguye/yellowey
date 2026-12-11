import type { OpenEventOverlayState } from "../eventOverlay.types";
import { getDateKey } from "../../../shared/calendarDate";

const CURRENT = ':is([data-pager-visible="true"], [data-pager-current])';
const POPOVER_ROOM = 376;
const NARROW_ANCHOR = 160;

function anchorSelectors(state: OpenEventOverlayState): string[] {
  if (state.mode === "create") {
    const draft = `${CURRENT} [data-event-draft]`;

    const released = state.anchorDate ? [`${draft}[data-date="${state.anchorDate}"]`] : [];

    return [...released, draft, `${CURRENT} [data-date="${getDateKey(state.draft.date)}"]`];
  }

  const id = state.eventId.replace(/["\\]/g, "\\$&");

  const calendar = [
    `${CURRENT} button[data-event-id="${id}"][data-date="${state.anchor.date}"]`,
    `${CURRENT} button[data-event-id="${id}"]`,
  ];

  const timeline = `[data-timeline-event="${id}"]`;

  return state.anchor.source === "timeline" ? [timeline, ...calendar] : [...calendar, timeline];
}

export function findEventAnchor(state: OpenEventOverlayState): HTMLElement | null {
  if (state.mode !== "create" && state.anchor.source === "calendar") {
    const id = state.eventId.replace(/["\\]/g, "\\$&");
    const segment = [
      ...document.querySelectorAll<HTMLElement>(
        `${CURRENT} button[data-event-id="${id}"][data-range-start][data-range-end]`,
      ),
    ].find(
      (element) =>
        element.dataset.rangeStart! <= state.anchor.date &&
        state.anchor.date <= element.dataset.rangeEnd!,
    );

    if (segment) return segment;
  }

  for (const selector of anchorSelectors(state)) {
    const element = document.querySelector<HTMLElement>(selector);

    if (element) {
      return element;
    }
  }

  return null;
}

export function measureEventAnchor(state: OpenEventOverlayState): DOMRect {
  if (state.mode === "create" && state.anchorPoint) {
    const { x, y } = state.anchorPoint;

    if (Number.isFinite(x) && Number.isFinite(y)) {
      return new DOMRect(
        Math.max(0, Math.min(x, window.innerWidth)),
        Math.max(0, Math.min(y, window.innerHeight)),
        0,
        0,
      );
    }
  }

  const element = findEventAnchor(state) ?? document.querySelector(".calendar-surface");

  const rect = (element ?? document.body).getBoundingClientRect();

  const roomy = window.innerWidth - rect.right >= POPOVER_ROOM || rect.left >= POPOVER_ROOM;

  return roomy
    ? rect
    : new DOMRect(rect.x, rect.y, Math.min(rect.width, NARROW_ANCHOR), rect.height);
}

export function restoreEventFocus(state: OpenEventOverlayState | null) {
  const anchor = state && findEventAnchor(state);

  const target = anchor?.matches("button")
    ? anchor
    : (document.querySelector<HTMLElement>(
        `${CURRENT} [data-focus-fallback][aria-pressed="true"]`,
      ) ?? document.querySelector<HTMLElement>('[data-focus-fallback][aria-pressed="true"]'));

  target?.scrollIntoView?.({
    block: "nearest",
    inline: "nearest",
  });

  target?.focus({ preventScroll: true });
}
