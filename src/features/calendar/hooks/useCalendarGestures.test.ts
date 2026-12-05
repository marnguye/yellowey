import { cleanup, fireEvent, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { LONG_PRESS_MS, useCalendarGestures } from "./useCalendarGestures";

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.runAllTimers();
  vi.useRealTimers();
  cleanup();
  document.body.replaceChildren();
});

function setup() {
  const container = document.createElement("div");
  const slot = document.createElement("div");
  const input = document.createElement("input");
  slot.dataset.gesture = "slot";
  container.append(slot, input);
  document.body.append(container);

  const handlers = { onSwipe: vi.fn(), onTap: vi.fn(), onLongPress: vi.fn() };

  renderHook(() => useCalendarGestures({ current: container }, handlers));

  const touch = (
    type: "pointerDown" | "pointerMove" | "pointerUp" | "pointerCancel",
    x: number,
    y: number,
    target: Element = slot,
    pointerId = 1,
  ) => fireEvent[type](target, { pointerType: "touch", pointerId, clientX: x, clientY: y });

  return { ...handlers, input, touch };
}

describe("useCalendarGestures", () => {
  it.each([
    [80, 1],
    [280, -1],
  ])("navigates once for a swipe ending at %i", (end, direction) => {
    const { touch, onSwipe, onTap } = setup();

    touch("pointerDown", 180, 300);
    touch("pointerMove", (180 + end) / 2, 302);
    touch("pointerUp", end, 304);

    expect(onSwipe).toHaveBeenCalledExactlyOnceWith(direction);
    expect(onTap).not.toHaveBeenCalled();
  });

  it("rejects vertical scrolling", () => {
    const { touch, onSwipe, onTap, onLongPress } = setup();

    touch("pointerDown", 180, 300);
    touch("pointerMove", 185, 260);
    touch("pointerUp", 60, 100);

    expect(onSwipe).not.toHaveBeenCalled();
    expect(onTap).not.toHaveBeenCalled();
    expect(onLongPress).not.toHaveBeenCalled();
  });

  it("cancels on pointer cancel, a second finger, edges and fields", () => {
    const { touch, onSwipe, input } = setup();

    touch("pointerDown", 180, 300);
    touch("pointerMove", 120, 300);
    touch("pointerCancel", 60, 300);
    touch("pointerUp", 60, 300);

    touch("pointerDown", 180, 300);
    touch("pointerDown", 220, 300, undefined, 2);
    touch("pointerUp", 60, 300);
    touch("pointerUp", 220, 300, undefined, 2);

    touch("pointerDown", 5, 300);
    touch("pointerMove", 200, 300);
    touch("pointerUp", 200, 300);

    touch("pointerDown", 180, 300, input);
    touch("pointerUp", 60, 300, input);

    expect(onSwipe).not.toHaveBeenCalled();
  });

  it("separates tap from long press and cancels a moved long press", () => {
    const { touch, onTap, onLongPress } = setup();

    touch("pointerDown", 180, 300);
    touch("pointerUp", 180, 300);
    expect(onTap).toHaveBeenCalledTimes(1);

    touch("pointerDown", 180, 300);
    vi.advanceTimersByTime(LONG_PRESS_MS);
    touch("pointerUp", 180, 300);
    expect(onLongPress).toHaveBeenCalledTimes(1);

    touch("pointerDown", 180, 300);
    touch("pointerMove", 180, 330);
    vi.advanceTimersByTime(LONG_PRESS_MS);
    touch("pointerUp", 180, 330);
    expect(onLongPress).toHaveBeenCalledTimes(1);
    expect(onTap).toHaveBeenCalledTimes(1);
  });
});
