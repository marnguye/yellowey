import { getSettleDuration } from "./calendarPagerMotion";

export function createCalendarPagerController(root: HTMLElement) {
  let timer: number | undefined;
  let frame: number | undefined;
  let pendingPosition: number | null = null;
  let complete: (() => void) | null = null;
  let offset = 0;
  let dragBase = 0;
  let consumedPages = 0;
  let tracks = Array.from(root.querySelectorAll<HTMLElement>("[data-pager-track]"));
  const observer = new MutationObserver(() => {
    tracks = Array.from(root.querySelectorAll<HTMLElement>("[data-pager-track]"));
  });
  observer.observe(root, { childList: true, subtree: true });

  function place(x: number, duration: number) {
    for (const track of tracks) {
      track.style.transition = duration
        ? `transform ${duration}ms cubic-bezier(0.2, 0.8, 0.2, 1)`
        : "";
      track.style.transform = x ? `translate3d(${x}px, 0, 0)` : "";
    }
    root.dispatchEvent(new CustomEvent("calendar:viewportchange", { bubbles: true }));
  }

  const getPageWidth = () => (tracks[0]?.clientWidth ?? 0) / 3 || root.clientWidth;

  function finish() {
    window.clearTimeout(timer);
    if (frame !== undefined) cancelAnimationFrame(frame);
    frame = undefined;
    if (pendingPosition !== null) {
      place(pendingPosition, 0);
      pendingPosition = null;
    }
    const pending = complete;
    complete = null;
    pending?.();
  }

  function schedulePlace(x: number) {
    pendingPosition = x;
    if (frame !== undefined) return;
    frame = requestAnimationFrame(() => {
      frame = undefined;
      if (pendingPosition === null) return;
      place(pendingPosition, 0);
      pendingPosition = null;
    });
  }

  function drag(dx: number, onSwipe?: (direction: -1 | 1, count?: number) => void) {
    if (consumedPages === 0) dragBase = offset;
    const width = getPageWidth();
    const total = dragBase + dx;
    const targetPages = width ? Math.trunc(total / width) : 0;
    const crossed = targetPages - consumedPages;
    consumedPages = targetPages;
    if (crossed && onSwipe) onSwipe(crossed < 0 ? 1 : -1, Math.abs(crossed));
    schedulePlace(total - targetPages * width);
  }

  function release(
    dx: number,
    velocity: number,
    onSwipe: (direction: -1 | 1, count?: number) => void,
    snap = true,
  ) {
    const width = getPageWidth();
    const total = dragBase + dx - consumedPages * width;
    const count = width && snap ? Math.round(Math.abs(total) / width) : 0;
    const direction = count ? (total < 0 ? 1 : -1) : 0;
    consumedPages = 0;
    if (!snap) {
      offset = total;
      dragBase = total;
      place(total, 0);
      return;
    }
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    const duration = reduced ? 0 : getSettleDuration(total, velocity);
    offset = 0;
    dragBase = 0;
    complete = () => {
      if (direction) onSwipe(direction, count);
      place(0, 0);
    };
    if (!duration) finish();
    else {
      if (frame !== undefined) cancelAnimationFrame(frame);
      frame = undefined;
      pendingPosition = null;
      place(0, duration);
      timer = window.setTimeout(finish, duration);
    }
  }

  function slide(
    direction: -1 | 1,
    onSwipe: (direction: -1 | 1, count?: number) => void,
    done: () => void,
  ) {
    finish();
    const width = getPageWidth();
    const target = offset - direction * width;
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    const duration = width && !reduced ? getSettleDuration(-direction * width, 0) : 0;
    complete = () => {
      onSwipe(direction);
      offset = target + direction * width;
      dragBase = offset;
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
    if (frame !== undefined) cancelAnimationFrame(frame);
    frame = undefined;
    pendingPosition = null;
    complete = null;
    offset = 0;
    dragBase = 0;
    consumedPages = 0;
    place(0, 0);
  }

  function cancelDrag(onSwipe: (direction: -1 | 1, count?: number) => void) {
    if (consumedPages) {
      onSwipe(consumedPages < 0 ? -1 : 1, Math.abs(consumedPages));
    }
    consumedPages = 0;
    offset = dragBase;
    dragBase = offset;
    schedulePlace(offset);
  }

  function dispose() {
    reset();
    observer.disconnect();
  }

  return { drag, release, slide, finish, reset, cancelDrag, dispose };
}
