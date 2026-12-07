import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { CalendarVisibilityToggle } from "./CalendarVisibilityToggle";

afterEach(cleanup);

describe("CalendarVisibilityToggle", () => {
  it("uses the calendar color as its checked indicator and toggles accessibly", () => {
    const onChange = vi.fn();
    render(
      <CalendarVisibilityToggle name="Personal" color="#4a90e2" visible onChange={onChange} />,
    );

    const control = screen.getByRole("checkbox", { name: "Show Personal" });
    expect(control.getAttribute("aria-checked")).toBe("true");
    expect((control.firstElementChild as HTMLElement).style.backgroundColor).toBe(
      "rgb(74, 144, 226)",
    );
    fireEvent.click(control);
    expect(onChange).toHaveBeenCalledWith(false);
  });

  it("keeps hidden calendars represented by their color outline", () => {
    render(
      <CalendarVisibilityToggle name="Work" color="#4a90e2" visible={false} onChange={vi.fn()} />,
    );

    const control = screen.getByRole("checkbox", { name: "Show Work" });
    expect(control.getAttribute("aria-checked")).toBe("false");
    const indicator = control.firstElementChild as HTMLElement;
    expect(indicator.style.backgroundColor).toBe("transparent");
    expect(indicator.style.borderColor).toBe("rgb(74, 144, 226)");
  });
});
