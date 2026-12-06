import { flushSync } from "react-dom";

import { getSettleDuration, getSwipeDirection } from "./calendarPagerMotion";

export function createCalendarPagerController(root: HTMLElement) {
  let timer: number | undefined;
  let complete: (() => void) | null = null;

  const getTracks = () => Array.from(root.querySelectorAll<HTMLElement>("[data-pager-track]"));

  function place(x: number, duration: number) {
    for (const track of getTracks()) {
      track.style.transition = duration
        ? `transform ${duration}ms cubic-bezier(0.2, 0.8, 0.2, 1)`
        : "";
      track.style.transform = x ? `translate3d(${x}px, 0, 0)` : "";
    }
  }

  const getPageWidth = () => (getTracks()[0]?.clientWidth ?? 0) / 3;

  function finish() {
    window.clearTimeout(timer);

    const pending = complete;
    complete = null;
    pending?.();
  }

  function drag(dx: number) {
    const width = getPageWidth() || Math.abs(dx);

    place(Math.max(-width, Math.min(width, dx)), 0);
  }

  function settle(
    direction: -1 | 0 | 1,
    dx: number,
    velocity: number,
    onSwipe: (direction: -1 | 1) => void,
    done?: () => void,
  ) {
    const width = getPageWidth();
    const target = direction ? -direction * width : 0;
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    const duration = width && !reduced ? getSettleDuration(target - dx, velocity) : 0;

    complete = () => {
      if (direction) {
        flushSync(() => onSwipe(direction));
      }

      place(0, 0);
      done?.();
    };

    if (!duration) {
      finish();
      return;
    }

    place(target, duration);
    timer = window.setTimeout(finish, duration);
  }

  function release(dx: number, velocity: number, onSwipe: (direction: -1 | 1) => void) {
    settle(getSwipeDirection(dx, velocity, getPageWidth()), dx, velocity, onSwipe);
  }

  function slide(direction: -1 | 1, onSwipe: (direction: -1 | 1) => void, done: () => void) {
    finish();
    settle(direction, 0, 0, onSwipe, done);
  }

  function reset() {
    window.clearTimeout(timer);
    complete = null;
    place(0, 0);
  }

  return { drag, release, slide, finish, reset };
}
