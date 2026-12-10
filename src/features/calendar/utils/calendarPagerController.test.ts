import { afterEach, describe, expect, it, vi } from "vitest";

import { createCalendarPagerController } from "./calendarPagerController";

function createRoot() {
  const root = document.createElement("div");
  const track = document.createElement("div");

  track.setAttribute("data-pager-track", "");
  Object.defineProperty(track, "clientWidth", { value: 900 });
  root.append(track);

  return { root, track };
}

afterEach(() => {
  vi.useRealTimers();
});

describe("createCalendarPagerController", () => {
  it("keeps partial movement and rebases completed periods", () => {
    vi.useFakeTimers();
    const { root, track } = createRoot();
    const pager = createCalendarPagerController(root);
    const onSwipe = vi.fn();

    pager.release(-120, -1, onSwipe);
    expect(track.style.transform).toBe("translate3d(-120px, 0px, 0px)");
    expect(onSwipe).not.toHaveBeenCalled();
    pager.release(-200, -1, onSwipe);

    expect(onSwipe.mock.calls).toEqual([[1, 1]]);
    expect(track.style.transform).toBe("translate3d(-20px, 0px, 0px)");
  });

  it("drops a pending transition on reset", () => {
    vi.useFakeTimers();
    const pager = createCalendarPagerController(createRoot().root);
    const onSwipe = vi.fn();

    pager.release(200, 1, onSwipe);
    pager.reset();
    vi.runAllTimers();

    expect(onSwipe).not.toHaveBeenCalled();
  });
});
