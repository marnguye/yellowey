import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { CalendarSidebarCalendarDialog } from "./CalendarSidebarCalendarDialog";

describe("CalendarSidebarCalendarDialog", () => {
  it("keeps invalid names in the editor and does not write", () => {
    const onSave = vi.fn();
    render(
      <CalendarSidebarCalendarDialog
        calendar={null}
        deleting={false}
        open
        eventCount={0}
        onOpenChange={vi.fn()}
        onSave={onSave}
        onDelete={vi.fn()}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(screen.getByRole("alert").textContent).toContain("1 and 80");
    expect(onSave).not.toHaveBeenCalled();
  });

  it("explains that deletion removes local events", () => {
    render(
      <CalendarSidebarCalendarDialog
        calendar={null}
        deleting
        open
        eventCount={2}
        onOpenChange={vi.fn()}
        onSave={vi.fn()}
        onDelete={vi.fn()}
      />,
    );
    expect(screen.getByText(/its 2 events from this Mac/)).toBeTruthy();
    expect(screen.getByRole("button", { name: "Delete" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Cancel" })).toBeTruthy();
  });
});
