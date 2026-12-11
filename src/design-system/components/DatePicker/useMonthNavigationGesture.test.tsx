import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { useRef } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useMonthNavigationGesture } from "./useMonthNavigationGesture";

function MonthGestureSurface({ onStep }: { onStep: (direction: -1 | 1) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useMonthNavigationGesture(ref, onStep);
  return (
    <div ref={ref} data-testid="month-surface">
      <button type="button">Date</button>
    </div>
  );
}

describe("useMonthNavigationGesture", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it("changes one month on horizontal touch swipe and suppresses accidental selection", () => {
    const onStep = vi.fn();
    render(<MonthGestureSurface onStep={onStep} />);
    const root = screen.getByTestId("month-surface");
    const dateButton = screen.getByRole("button", { name: "Date" });
    const select = vi.fn();

    dateButton.addEventListener("click", select);
    fireEvent.pointerDown(root, {
      pointerId: 1,
      pointerType: "touch",
      isPrimary: true,
      button: 0,
      clientX: 120,
      clientY: 40,
    });
    fireEvent.pointerMove(root, {
      pointerId: 1,
      pointerType: "touch",
      clientX: 60,
      clientY: 42,
    });
    fireEvent.pointerUp(root, {
      pointerId: 1,
      pointerType: "touch",
      clientX: 60,
      clientY: 42,
    });
    fireEvent.click(dateButton);

    expect(onStep).toHaveBeenCalledExactlyOnceWith(1);
    expect(select).not.toHaveBeenCalled();
  });

  it("supports horizontal wheel and Shift plus wheel without duplicate month steps", () => {
    const onStep = vi.fn();
    render(<MonthGestureSurface onStep={onStep} />);
    const root = screen.getByTestId("month-surface");
    const first = new WheelEvent("wheel", { deltaX: -60, bubbles: true, cancelable: true });
    const momentum = new WheelEvent("wheel", { deltaX: -80, bubbles: true, cancelable: true });
    const shifted = new WheelEvent("wheel", {
      deltaY: 4,
      deltaMode: 1,
      shiftKey: true,
      bubbles: true,
      cancelable: true,
    });

    root.dispatchEvent(first);
    root.dispatchEvent(momentum);
    expect(first.defaultPrevented).toBe(true);
    expect(onStep).toHaveBeenCalledExactlyOnceWith(1);

    vi.advanceTimersByTime(240);
    root.dispatchEvent(shifted);
    expect(shifted.defaultPrevented).toBe(true);
    expect(onStep.mock.calls).toEqual([[1], [-1]]);
  });
});
