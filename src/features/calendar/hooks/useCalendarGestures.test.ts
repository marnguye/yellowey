import { cleanup, fireEvent, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { CalendarDragHandler } from "../utils/calendarGesture.types";
import { EDGE_PAGING } from "../utils/calendarEdgePaging";
import { LONG_PRESS_MS, useCalendarGestures } from "./useCalendarGestures";

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  cleanup();
  vi.runAllTimers();
  vi.useRealTimers();
  document.body.replaceChildren();
});

function setup() {
  const container = document.createElement("div");
  const slot = document.createElement("div");
  const input = document.createElement("input");
  const event = document.createElement("button");

  slot.dataset.gesture = "slot";

  event.dataset.gesture = "event";
  event.dataset.draggable = "true";
  event.dataset.eventId = "event-1";
  event.dataset.date = "2026-12-05";

  container.append(slot, input, event);
  container.getBoundingClientRect = () => ({ left: 0, right: 1000 }) as DOMRect;
  document.body.append(container);

  const handlers = {
    onSwipe: vi.fn(),
    onTap: vi.fn(),
    onLongPress: vi.fn(),
    onDrag: vi.fn<CalendarDragHandler>(),
  };

  renderHook(() => useCalendarGestures({ current: container }, handlers));

  const touch = (
    type: "pointerDown" | "pointerMove" | "pointerUp" | "pointerCancel",
    x: number,
    y: number,
    target: Element = slot,
    pointerId = 1,
  ) =>
    fireEvent[type](target, {
      pointerType: "touch",
      pointerId,
      clientX: x,
      clientY: y,
    });

  const mouse = (
    type: "pointerDown" | "pointerMove" | "pointerUp",
    x: number,
    y: number,
    target: Element = event,
  ) =>
    fireEvent[type](target, {
      pointerType: "mouse",
      pointerId: 1,
      button: 0,
      clientX: x,
      clientY: y,
    });

  return { ...handlers, input, event, touch, mouse };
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

  it("starts a desktop drag after crossing the movement threshold", () => {
    const { mouse, onDrag, onSwipe } = setup();

    mouse("pointerDown", 180, 300);
    mouse("pointerMove", 182, 302);

    expect(onDrag).not.toHaveBeenCalled();

    mouse("pointerMove", 180, 320);
    mouse("pointerMove", 200, 350);
    mouse("pointerUp", 200, 350);

    expect(onDrag.mock.calls.map(([phase]) => phase)).toEqual(["start", "move", "end"]);

    expect(onSwipe).not.toHaveBeenCalled();
  });

  it("starts a touch drag after a long press", () => {
    const { touch, event, onDrag, onLongPress, onSwipe } = setup();

    touch("pointerDown", 180, 300, event);

    vi.advanceTimersByTime(LONG_PRESS_MS);

    touch("pointerMove", 180, 340, event);
    touch("pointerMove", 240, 380, event);
    touch("pointerUp", 240, 380, event);

    expect(onDrag.mock.calls.map(([phase]) => phase)).toEqual(["start", "move", "end"]);

    expect(onDrag).toHaveBeenLastCalledWith("end", {
      kind: "move",
      eventId: "event-1",
      sourceDate: "2026-12-05",
      origin: { x: 180, y: 300 },
      position: { x: 240, y: 380 },
    });

    expect(onLongPress).not.toHaveBeenCalled();
    expect(onSwipe).not.toHaveBeenCalled();
  });

  it("preserves the event menu for a stationary long press", () => {
    const { touch, event, onLongPress, onDrag } = setup();

    touch("pointerDown", 180, 300, event);

    vi.advanceTimersByTime(LONG_PRESS_MS);

    touch("pointerUp", 180, 300, event);

    expect(onLongPress).toHaveBeenCalledExactlyOnceWith(event, 300, 180);

    expect(onDrag).not.toHaveBeenCalled();
  });

  it("does not drag an event before the long press threshold", () => {
    const { touch, event, onDrag, onLongPress } = setup();

    touch("pointerDown", 180, 300, event);
    touch("pointerMove", 180, 340, event);

    vi.advanceTimersByTime(LONG_PRESS_MS);

    touch("pointerUp", 180, 340, event);

    expect(onDrag).not.toHaveBeenCalled();
    expect(onLongPress).not.toHaveBeenCalled();
  });

  it("cancels a drag without committing on pointer cancel", () => {
    const { touch, event, onDrag } = setup();

    touch("pointerDown", 180, 300, event);

    vi.advanceTimersByTime(LONG_PRESS_MS);

    touch("pointerMove", 180, 340, event);
    touch("pointerCancel", 180, 340, event);
    touch("pointerUp", 180, 340, event);

    expect(onDrag.mock.calls.map(([phase]) => phase)).toEqual(["start", "cancel"]);
  });

  it("cancels a desktop drag on Escape", () => {
    const { mouse, onDrag } = setup();

    mouse("pointerDown", 180, 300);
    mouse("pointerMove", 180, 340);

    fireEvent.keyDown(window, { key: "Escape" });

    mouse("pointerUp", 180, 340);

    expect(onDrag.mock.calls.map(([phase]) => phase)).toEqual(["start", "cancel"]);
  });

  it("cancels an active drag when a second finger touches", () => {
    const { touch, event, onDrag } = setup();

    touch("pointerDown", 180, 300, event);

    vi.advanceTimersByTime(LONG_PRESS_MS);

    touch("pointerMove", 180, 340, event);
    touch("pointerDown", 220, 340, event, 2);

    touch("pointerUp", 180, 340, event);
    touch("pointerUp", 220, 340, event, 2);

    expect(onDrag.mock.calls.map(([phase]) => phase)).toEqual(["start", "cancel"]);
  });
});

describe("edge paging during manipulation", () => {
  function drag(x: number) {
    const setupResult = setup();

    setupResult.mouse("pointerDown", 500, 100);
    setupResult.mouse("pointerMove", 510, 100);
    setupResult.mouse("pointerMove", x, 100);

    return setupResult;
  }

  it("pages after the dwell delay, once per repeat interval", () => {
    const { onSwipe, onDrag } = drag(995);

    expect(onDrag).toHaveBeenCalledWith("start", expect.anything());
    vi.advanceTimersByTime(EDGE_PAGING.dwellMs - 1);
    expect(onSwipe).not.toHaveBeenCalled();

    vi.advanceTimersByTime(1);
    expect(onSwipe).toHaveBeenCalledExactlyOnceWith(1);

    vi.advanceTimersByTime(EDGE_PAGING.repeatMs);
    expect(onSwipe).toHaveBeenCalledTimes(2);
  });

  it("pages toward the previous period at the left edge", () => {
    const { onSwipe } = drag(5);

    vi.advanceTimersByTime(EDGE_PAGING.dwellMs);

    expect(onSwipe).toHaveBeenCalledExactlyOnceWith(-1);
  });

  it("cancels the pending page when the pointer leaves the zone", () => {
    const { onSwipe, mouse } = drag(995);

    vi.advanceTimersByTime(EDGE_PAGING.dwellMs - 50);
    mouse("pointerMove", 500, 100);
    vi.advanceTimersByTime(EDGE_PAGING.dwellMs * 3);

    expect(onSwipe).not.toHaveBeenCalled();
  });

  it("keeps the manipulation alive across a page and re-evaluates it", () => {
    const { onSwipe, onDrag } = drag(995);
    const before = onDrag.mock.calls.length;

    vi.advanceTimersByTime(EDGE_PAGING.dwellMs);

    expect(onSwipe).toHaveBeenCalledTimes(1);
    expect(onDrag.mock.calls.length).toBeGreaterThan(before);
    expect(onDrag).not.toHaveBeenCalledWith("cancel", expect.anything());
  });

  it("stops paging on release and on Escape", () => {
    const first = drag(995);

    vi.advanceTimersByTime(EDGE_PAGING.dwellMs);
    first.mouse("pointerUp", 995, 100);
    vi.advanceTimersByTime(EDGE_PAGING.repeatMs * 4);
    expect(first.onSwipe).toHaveBeenCalledTimes(1);
    expect(first.onDrag).toHaveBeenCalledWith("end", expect.anything());

    const second = drag(995);

    fireEvent.keyDown(window, { key: "Escape" });
    vi.advanceTimersByTime(EDGE_PAGING.dwellMs * 4);
    expect(second.onSwipe).not.toHaveBeenCalled();
    expect(second.onDrag).toHaveBeenCalledWith("cancel", expect.anything());
  });

  it("does not page while hovering or before the drag is established", () => {
    const { onSwipe, mouse } = setup();

    mouse("pointerMove", 995, 100);
    vi.advanceTimersByTime(EDGE_PAGING.dwellMs * 2);
    expect(onSwipe).not.toHaveBeenCalled();

    mouse("pointerDown", 995, 100);
    mouse("pointerMove", 997, 100);
    vi.advanceTimersByTime(EDGE_PAGING.dwellMs * 2);
    expect(onSwipe).not.toHaveBeenCalled();
  });
});
