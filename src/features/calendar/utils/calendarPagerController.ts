import { flushSync } from "react-dom";

import { getSettleDuration } from "./calendarPagerMotion";

export function createCalendarPagerController(root: HTMLElement) {
  let timer: number | undefined;
  let complete: (() => void) | null = null;
  let offset = 0;

  const getTracks = () => Array.from(root.querySelectorAll<HTMLElement>("[data-pager-track]"));

  function place(x: number, duration: number) {
    for (const track of getTracks()) {
      track.style.transition = duration
        ? `transform ${duration}ms cubic-bezier(0.2, 0.8, 0.2, 1)`
        : "";
      track.style.transform = x ? `translate3d(${x}px, 0, 0)` : "";
    }
  }

  const getPageWidth = () => (getTracks()[0]?.clientWidth ?? 0) / 3 || root.clientWidth;

  function finish() {
    window.clearTimeout(timer);

    const pending = complete;
    complete = null;
    pending?.();
  }

  function drag(dx: number) {
    place(offset + dx, 0);
  }

  function release(
    dx: number,
    _velocity: number,
    onSwipe: (direction: -1 | 1, count?: number) => void,
  ) {
    const width = getPageWidth();
    const total = offset + dx;
    const count = width ? Math.trunc(Math.abs(total) / width) : 0;
    const direction = count ? (total < 0 ? 1 : -1) : 0;
    const remainder = total + (direction ? direction * count * width : 0);

    complete = () => {
      if (direction) flushSync(() => onSwipe(direction, count));
      offset = remainder;
      place(offset, 0);
    };

    finish();
  }

  function slide(
    direction: -1 | 1,
    onSwipe: (direction: -1 | 1, count?: number) => void,
    done: () => void,
  ) {
    finish();
    const target = offset - direction * getPageWidth();
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    const width = getPageWidth();
    const duration = width && !reduced ? getSettleDuration(-direction * width, 0) : 0;
    complete = () => {
      flushSync(() => onSwipe(direction));
      offset = target + direction * getPageWidth();
      place(offset, 0);
      done();
    };
    if (!duration) finish();
    else {
      place(target, duration);
      timer = window.setTimeout(finish, duration);
    }
  }

  function reset() {
    window.clearTimeout(timer);
    complete = null;
    offset = 0;
    place(0, 0);
  }

  return { drag, release, slide, finish, reset };
}
