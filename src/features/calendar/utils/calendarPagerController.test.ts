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
  it("snaps the viewport after a completed period", () => {
    vi.useFakeTimers();
    const { root, track } = createRoot();
    const pager = createCalendarPagerController(root);
    const onSwipe = vi.fn();

    pager.release(-320, -1, onSwipe);
    expect(onSwipe).not.toHaveBeenCalled();
    vi.advanceTimersByTime(300);

    expect(onSwipe.mock.calls).toEqual([[1, 1]]);
    expect(track.style.transform).toBe("");
  });

  it("retains partial displacement when period snapping is disabled", () => {
    vi.useFakeTimers();
    const { root, track } = createRoot();
    const pager = createCalendarPagerController(root);
    const onSwipe = vi.fn();

    pager.release(-120, -1, onSwipe, false);
    vi.advanceTimersByTime(16);

    expect(track.style.transform).toBe("translate3d(-120px, 0px, 0px)");
    expect(onSwipe).not.toHaveBeenCalled();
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

  it("rebases as cumulative drag crosses each period and preserves the pointer displacement on reversal", async () => {
    const { root, track } = createRoot();
    const pager = createCalendarPagerController(root);
    const onSwipe = vi.fn();
    const frame = () => new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));

    pager.drag(-330, onSwipe);
    await frame();
    expect(onSwipe.mock.calls).toEqual([[1, 1]]);
    expect(track.style.transform).toBe("translate3d(-30px, 0px, 0px)");
    pager.drag(-640, onSwipe);
    await frame();
    expect(onSwipe.mock.calls).toEqual([
      [1, 1],
      [1, 1],
    ]);
    expect(track.style.transform).toBe("translate3d(-40px, 0px, 0px)");
    pager.drag(-280, onSwipe);
    await frame();
    expect(onSwipe.mock.calls).toEqual([
      [1, 1],
      [1, 1],
      [-1, 2],
    ]);
    expect(track.style.transform).toBe("translate3d(-280px, 0px, 0px)");
  });
});
