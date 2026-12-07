import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { useState } from "react";
import { afterEach, describe, expect, it } from "vitest";

import { getDateKey, getToday } from "../../../shared/calendarDate";
import { DatePicker } from "./DatePicker";

afterEach(cleanup);

function ControlledPicker({
  initialValue = "2026-12-04",
  minDate,
  maxDate,
}: {
  initialValue?: string;
  minDate?: string;
  maxDate?: string;
}) {
  const [value, setValue] = useState(initialValue);

  return (
    <>
      <DatePicker
        value={value}
        onChange={setValue}
        label="Starts date"
        minDate={minDate}
        maxDate={maxDate}
      />
      <output>{value}</output>
    </>
  );
}

async function openPicker() {
  const trigger = screen.getByRole("button", { name: "Starts date" });
  fireEvent.click(trigger);

  const dialog = await screen.findByRole("dialog", { name: "Starts date date picker" });

  return { trigger, dialog };
}

describe("DatePicker", () => {
  it("opens without changing the value and returns focus after Escape", async () => {
    render(<ControlledPicker />);

    const { trigger, dialog } = await openPicker();
    expect(screen.getByText("2026-12-04").textContent).toBe("2026-12-04");
    expect(dialog.textContent).toContain("December");

    fireEvent.keyDown(dialog, { key: "Escape" });

    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(trigger).toBe(document.activeElement);
    expect(screen.getByText("2026-12-04").textContent).toBe("2026-12-04");
  });

  it("selects a day and restores focus to its trigger", async () => {
    render(<ControlledPicker />);
    const { trigger } = await openPicker();

    fireEvent.click(screen.getByRole("button", { name: "Saturday, 05.12.2026" }));

    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(screen.getByText("2026-12-05").textContent).toBe("2026-12-05");
    expect(trigger).toBe(document.activeElement);
  });

  it("jumps directly by year and month and supports leap-day selection", async () => {
    render(<ControlledPicker />);
    await openPicker();

    fireEvent.click(screen.getByRole("button", { name: /^Choose year/ }));
    fireEvent.click(screen.getByRole("button", { name: "2024" }));
    fireEvent.click(screen.getByRole("button", { name: /^Choose month/ }));
    fireEvent.click(screen.getByRole("button", { name: "Feb" }));
    expect(screen.getByText("2026-12-04").textContent).toBe("2026-12-04");

    fireEvent.click(screen.getByRole("button", { name: "Thursday, 29.02.2024" }));
    expect(screen.getByText("2024-02-29").textContent).toBe("2024-02-29");
  });

  it("navigates months without changing the selected value", async () => {
    render(<ControlledPicker />);
    await openPicker();

    fireEvent.click(screen.getByRole("button", { name: "Previous month" }));
    expect(screen.getByRole("heading", { name: "November 2026" })).toBeTruthy();
    expect(screen.getByText("2026-12-04").textContent).toBe("2026-12-04");

    fireEvent.click(screen.getByRole("button", { name: "Next month" }));
    expect(screen.getByRole("heading", { name: "December 2026" })).toBeTruthy();
    expect(screen.getByText("2026-12-04").textContent).toBe("2026-12-04");
  });

  it("disables dates outside its range", async () => {
    render(<ControlledPicker minDate="2026-12-10" maxDate="2026-12-20" />);
    await openPicker();

    expect(
      screen.getByRole("button", { name: "Thursday, 03.12.2026" }).hasAttribute("disabled"),
    ).toBe(true);
    expect(
      screen.getByRole("button", { name: "Thursday, 31.12.2026" }).hasAttribute("disabled"),
    ).toBe(true);
    expect(screen.getByRole("button", { name: "Previous month" }).hasAttribute("disabled")).toBe(
      true,
    );
    expect(screen.getByRole("button", { name: "Today" }).hasAttribute("disabled")).toBe(true);

    fireEvent.click(screen.getByRole("button", { name: "Thursday, 10.12.2026" }));
    expect(screen.getByText("2026-12-10").textContent).toBe("2026-12-10");
  });

  it("selects an allowed date from an adjacent month", async () => {
    render(<ControlledPicker initialValue="2026-11-30" maxDate="2026-12-31" />);
    await openPicker();

    fireEvent.click(screen.getByRole("button", { name: "Tuesday, 01.12.2026" }));
    expect(screen.getByText("2026-12-01").textContent).toBe("2026-12-01");
  });

  it("selects today only when the user activates the Today action", async () => {
    render(<ControlledPicker initialValue="2024-02-01" />);
    await openPicker();

    fireEvent.click(screen.getByRole("button", { name: "Today" }));
    expect(screen.getByText(getDateKey(getToday())).textContent).toBe(getDateKey(getToday()));
  });

  it("uses roving focus for arrows, week boundaries, month navigation, and selection", async () => {
    render(<ControlledPicker initialValue="2026-12-16" />);
    await openPicker();

    const selected = screen.getByRole("button", { name: "Wednesday, 16.12.2026" });
    expect(selected).toBe(document.activeElement);

    fireEvent.keyDown(selected, { key: "ArrowLeft", isComposing: true });
    expect(selected).toBe(document.activeElement);

    fireEvent.keyDown(selected, { key: "ArrowLeft" });
    expect(screen.getByRole("button", { name: "Tuesday, 15.12.2026" })).toBe(
      document.activeElement,
    );

    fireEvent.keyDown(document.activeElement!, { key: "ArrowDown" });
    expect(screen.getByRole("button", { name: "Tuesday, 22.12.2026" })).toBe(
      document.activeElement,
    );

    fireEvent.keyDown(document.activeElement!, { key: "Home" });
    expect(screen.getByRole("button", { name: "Monday, 21.12.2026" })).toBe(document.activeElement);

    fireEvent.keyDown(document.activeElement!, { key: "End" });
    expect(screen.getByRole("button", { name: "Sunday, 27.12.2026" })).toBe(document.activeElement);

    fireEvent.keyDown(document.activeElement!, { key: "PageUp" });
    const novemberDate = screen.getByRole("button", { name: "Friday, 27.11.2026" });
    expect(novemberDate).toBe(document.activeElement);

    fireEvent.keyDown(novemberDate, { key: " " });
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(screen.getByText("2026-11-27").textContent).toBe("2026-11-27");
  });

  it("uses the requested numeric date format", () => {
    const { rerender } = render(
      <DatePicker
        value="2026-12-04"
        onChange={() => undefined}
        label="Starts date"
        locale="en-US"
        dateFormat="YYYY-MM-DD"
      />,
    );

    expect(screen.getByRole("button", { name: "Starts date" }).textContent).toContain("2026-12-04");
    rerender(<DatePicker value="2026-12-04" onChange={() => undefined} label="Starts date" />);
    expect(screen.getByRole("button", { name: "Starts date" }).textContent).toContain("04.12.2026");
  });

  it("exposes invalid and disabled states accessibly", () => {
    const { rerender } = render(
      <DatePicker
        value="2026-12-04"
        onChange={() => undefined}
        label="Starts date"
        invalid
        errorMessage="Enter a valid start date."
      />,
    );

    const trigger = screen.getByRole("button", { name: "Starts date" });
    expect(trigger.getAttribute("aria-invalid")).toBe("true");
    const descriptions = trigger
      .getAttribute("aria-describedby")!
      .split(/\s+/)
      .map((id) => document.getElementById(id)?.textContent)
      .join(" ");
    expect(descriptions).toContain("Enter a valid start date.");

    rerender(
      <DatePicker value="2026-12-04" onChange={() => undefined} label="Starts date" disabled />,
    );
    expect(screen.getByRole("button", { name: "Starts date" }).hasAttribute("disabled")).toBe(true);
  });

  it("bounds the year list and month list by the date constraints", async () => {
    render(<ControlledPicker minDate="2026-03-10" maxDate="2027-02-01" />);
    await openPicker();

    fireEvent.click(screen.getByRole("button", { name: /^Choose year/ }));
    const years = screen.getByRole("group", { name: "Years" });
    expect(years.textContent).toBe("20262027");

    fireEvent.click(screen.getByRole("button", { name: /^Choose month/ }));
    expect(screen.getByRole("button", { name: "Feb" }).hasAttribute("disabled")).toBe(true);
    expect(screen.getByRole("button", { name: "Mar" }).hasAttribute("disabled")).toBe(false);
  });
});
