import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { useRef } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { useCalendarSemanticZoom } from "./useCalendarSemanticZoom";

function SemanticZoomSurface({
  enabled = true,
  setView = vi.fn(),
  setSelectedDate = vi.fn(),
  onTransitionStart = vi.fn(),
}: {
  enabled?: boolean;
  setView?: (view: "month" | "week" | "day" | number) => void;
  setSelectedDate?: (date: Date) => void;
  onTransitionStart?: () => void;
}) {
  const rootRef = useRef<HTMLDivElement>(null);
  useCalendarSemanticZoom({
    rootRef,
    enabled,
    view: "month",
    selectedDate: new Date(2027, 0, 4),
    setView,
    setSelectedDate,
    onTransitionStart,
  });

  return (
    <div ref={rootRef} data-testid="calendar">
      <button data-date="2027-01-04" type="button">
        Monday
      </button>
    </div>
  );
}

afterEach(cleanup);

describe("useCalendarSemanticZoom", () => {
  it("maps native trackpad pinch to one semantic transition", () => {
    const setView = vi.fn();
    const setSelectedDate = vi.fn();
    const onTransitionStart = vi.fn();
    render(
      <SemanticZoomSurface
        setView={setView}
        setSelectedDate={setSelectedDate}
        onTransitionStart={onTransitionStart}
      />,
    );
    const root = screen.getByTestId("calendar");
    const gestureStart = new Event("gesturestart", { bubbles: true, cancelable: true });
    const gestureChange = new Event("gesturechange", { bubbles: true, cancelable: true });
    Object.assign(gestureChange, { scale: 1.2, clientX: 20, clientY: 20 });

    root.dispatchEvent(gestureStart);
    root.dispatchEvent(gestureChange);
    fireEvent.wheel(root, { ctrlKey: true, deltaY: -80 });

    expect(gestureStart.defaultPrevented).toBe(true);
    expect(gestureChange.defaultPrevented).toBe(true);
    expect(setView).toHaveBeenCalledExactlyOnceWith("week");
    expect(setSelectedDate).toHaveBeenCalledExactlyOnceWith(new Date(2027, 0, 4));
    expect(onTransitionStart).toHaveBeenCalledOnce();
  });

  it("uses two-pointer touch spread", () => {
    const setView = vi.fn();
    render(<SemanticZoomSurface setView={setView} />);
    const root = screen.getByTestId("calendar");

    fireEvent.pointerDown(root, {
      pointerId: 1,
      pointerType: "touch",
      isPrimary: true,
      clientX: 100,
      clientY: 100,
    });
    fireEvent.pointerDown(root, {
      pointerId: 2,
      pointerType: "touch",
      isPrimary: false,
      clientX: 200,
      clientY: 100,
    });
    const move = new Event("pointermove", { bubbles: true, cancelable: true });
    Object.assign(move, { pointerId: 2, pointerType: "touch", clientX: 230, clientY: 100 });
    root.dispatchEvent(move);

    expect(move.defaultPrevented).toBe(true);
    expect(setView).toHaveBeenCalledExactlyOnceWith("week");
  });

  it("leaves browser zoom untouched when calendar cannot own gesture", () => {
    render(<SemanticZoomSurface enabled={false} />);
    const root = screen.getByTestId("calendar");
    const event = new WheelEvent("wheel", {
      ctrlKey: true,
      deltaY: -80,
      bubbles: true,
      cancelable: true,
    });

    root.dispatchEvent(event);

    expect(event.defaultPrevented).toBe(false);
  });
});
