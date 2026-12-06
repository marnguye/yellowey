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
  it("commits each interrupted transition exactly once", () => {
    vi.useFakeTimers();
    const { root, track } = createRoot();
    const pager = createCalendarPagerController(root);
    const onSwipe = vi.fn();

    pager.release(-200, -1, onSwipe);
    pager.finish();
    pager.release(-200, -1, onSwipe);
    vi.runAllTimers();

    expect(onSwipe.mock.calls).toEqual([[1], [1]]);
    expect(track.style.transform).toBe("");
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
