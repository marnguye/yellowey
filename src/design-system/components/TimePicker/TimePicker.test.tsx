import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { useState } from "react";
import { afterEach, describe, expect, it } from "vitest";

import { TimePicker } from "./TimePicker";
import { formatTimeValue, from12Hour, parseTime, to12Hour } from "./timeValue";
import type { TimePickerFormat } from "./timeValue";

afterEach(cleanup);

function Controlled({
  initialValue = "09:07",
  format = "24h",
  disabled = false,
  preserveDraftOnEscape = false,
}: {
  initialValue?: string;
  format?: TimePickerFormat;
  disabled?: boolean;
  preserveDraftOnEscape?: boolean;
}) {
  const [value, setValue] = useState(initialValue);

  return (
    <>
      <TimePicker
        label="Starts time"
        value={value}
        format={format}
        disabled={disabled}
        preserveDraftOnEscape={preserveDraftOnEscape}
        onChange={setValue}
      />
      <output>{value}</output>
    </>
  );
}

const committed = () => document.querySelector("output")!.textContent;

const field = () =>
  screen.getByRole<HTMLInputElement>("combobox", {
    name: "Starts time",
  });

const option = (name: string) => screen.getByRole("option", { name });

async function openPicker() {
  field().focus();

  fireEvent.keyDown(field(), { key: "ArrowDown" });

  return screen.findByRole("listbox");
}

function activeOption() {
  const id = field().getAttribute("aria-activedescendant");

  return id ? document.getElementById(id) : null;
}

describe("TimePicker", () => {
  it("parses short entry and rejects impossible times", () => {
    expect(parseTime("9")).toBe("09:00");
    expect(parseTime("937")).toBe("09:37");
    expect(parseTime("23:59")).toBe("23:59");
    expect(parseTime("24:00")).toBeNull();
    expect(parseTime("12:60")).toBeNull();
    expect(parseTime("ab")).toBeNull();
  });

  it("keeps the committed value while input is invalid and reverts on Escape", () => {
    render(<Controlled />);

    fireEvent.change(field(), { target: { value: "99" } });
    fireEvent.blur(field());

    expect(committed()).toBe("09:07");
    expect(field().getAttribute("aria-invalid")).toBe("true");
    expect(field().checkValidity()).toBe(false);

    fireEvent.keyDown(field(), { key: "Escape" });

    expect(field().value).toBe("09:07");
    expect(field().checkValidity()).toBe(true);
  });

  it("retains incomplete manual input until it is completed or reset", () => {
    render(<Controlled />);

    fireEvent.change(field(), { target: { value: "9:" } });
    expect(field().value).toBe("9:");
    expect(committed()).toBe("09:07");
    expect(field().getAttribute("aria-invalid")).toBe("true");

    fireEvent.keyDown(field(), { key: "Escape" });
    expect(field().value).toBe("09:07");
    expect(committed()).toBe("09:07");
  });

  it("can preserve invalid input when Escape belongs to the containing editor", () => {
    render(<Controlled preserveDraftOnEscape />);
    fireEvent.change(field(), { target: { value: "99" } });

    const escaped = fireEvent.keyDown(field(), { key: "Escape" });

    expect(escaped).toBe(true);
    expect(field().value).toBe("99");
    expect(field().getAttribute("aria-invalid")).toBe("true");
    expect(field().checkValidity()).toBe(false);
    expect(committed()).toBe("09:07");
  });

  it("has one closed tab stop and does not open while disabled", () => {
    render(<TimePicker label="Starts time" value="09:07" onChange={() => undefined} disabled />);
    expect(screen.getAllByRole("combobox", { name: "Starts time" })).toHaveLength(1);
    expect(field().hasAttribute("disabled")).toBe(true);

    fireEvent.click(field());
    fireEvent.keyDown(field(), { key: "ArrowDown" });
    expect(screen.queryByRole("listbox")).toBeNull();
  });

  it.each([
    [false, "Next"],
    [true, "Previous"],
  ])("does not steal focus on %s-tab navigation", async (shift, label) => {
    render(
      <>
        <button type="button">Previous</button>
        <Controlled />
        <button type="button">Next</button>
      </>,
    );
    fireEvent.click(field());
    await screen.findByRole("listbox", { name: "Starts time picker" });
    fireEvent.keyDown(field(), { key: "Tab", shiftKey: shift });
    const destination = screen.getByRole("button", { name: label });
    destination.focus();

    await waitFor(() => expect(screen.queryByRole("listbox")).toBeNull());
    expect(document.activeElement).toBe(destination);
  });

  it("leaves focus on an outside control when dismissed", async () => {
    render(
      <>
        <Controlled />
        <button type="button">Outside</button>
      </>,
    );
    fireEvent.click(field());
    await screen.findByRole("listbox", { name: "Starts time picker" });
    const outside = screen.getByRole("button", { name: "Outside" });
    outside.focus();
    fireEvent.pointerDown(outside);

    await waitFor(() => expect(screen.queryByRole("listbox")).toBeNull());
    expect(document.activeElement).toBe(outside);
  });

  it("commits exact minutes on blur", () => {
    render(<Controlled />);

    fireEvent.change(field(), { target: { value: "1:23" } });
    fireEvent.blur(field());

    expect(committed()).toBe("01:23");
  });

  it("uses a single focusable input without a separate trigger", () => {
    render(<Controlled />);

    expect(screen.getAllByRole("combobox")).toHaveLength(1);
    expect(screen.queryByRole("button")).toBeNull();
    expect(field().tabIndex).toBe(0);
  });

  it("opens the picker on click", async () => {
    render(<Controlled />);

    field().focus();
    fireEvent.click(field());

    expect(await screen.findByRole("listbox")).toBeTruthy();
    expect(field().getAttribute("aria-expanded")).toBe("true");
    expect(document.activeElement).toBe(field());
  });

  it("opens the picker with ArrowDown", async () => {
    render(<Controlled />);

    await openPicker();

    expect(field().getAttribute("aria-expanded")).toBe("true");
    expect(document.activeElement).toBe(field());
    expect(activeOption()).toBe(option("09:07"));
  });

  it("opens the picker with ArrowUp", async () => {
    render(<Controlled />);

    field().focus();
    fireEvent.keyDown(field(), { key: "ArrowUp" });

    expect(await screen.findByRole("listbox")).toBeTruthy();
    expect(activeOption()).toBe(option("09:07"));
  });

  it("presents one list of time choices", async () => {
    render(<Controlled />);

    await openPicker();

    expect(screen.getAllByRole("listbox")).toHaveLength(1);
    expect(screen.getAllByRole("option")).toHaveLength(97);
  });

  it("preserves the current time outside quarter-hour intervals", async () => {
    render(<Controlled />);

    await openPicker();

    expect(option("09:07").getAttribute("aria-selected")).toBe("true");
    expect(activeOption()).toBe(option("09:07"));
    expect(committed()).toBe("09:07");
  });

  it("selects a time and keeps focus on the input", async () => {
    render(<Controlled />);

    await openPicker();

    fireEvent.click(option("14:45"));

    expect(committed()).toBe("14:45");

    await waitFor(() => {
      expect(screen.queryByRole("listbox")).toBeNull();
      expect(document.activeElement).toBe(field());
    });

    expect(field().value).toBe("14:45");
  });

  it("closes the picker when selecting the current time", async () => {
    render(<Controlled />);

    await openPicker();

    fireEvent.click(option("09:07"));

    expect(committed()).toBe("09:07");

    await waitFor(() => {
      expect(screen.queryByRole("listbox")).toBeNull();
    });
  });

  it("navigates options without moving focus or committing", async () => {
    render(<Controlled />);

    await openPicker();

    fireEvent.keyDown(field(), { key: "ArrowDown" });

    expect(activeOption()).toBe(option("09:15"));
    expect(document.activeElement).toBe(field());
    expect(committed()).toBe("09:07");

    fireEvent.keyDown(field(), { key: "ArrowUp" });

    expect(activeOption()).toBe(option("09:07"));
  });

  it("commits the active option on Enter", async () => {
    render(<Controlled />);

    await openPicker();

    fireEvent.keyDown(field(), { key: "ArrowDown" });
    fireEvent.keyDown(field(), { key: "Enter" });

    expect(committed()).toBe("09:15");

    await waitFor(() => {
      expect(screen.queryByRole("listbox")).toBeNull();
      expect(document.activeElement).toBe(field());
    });
  });

  it("closes on Escape without committing the active option", async () => {
    render(<Controlled />);

    await openPicker();

    fireEvent.keyDown(field(), { key: "ArrowDown" });
    fireEvent.keyDown(field(), { key: "Escape" });

    expect(committed()).toBe("09:07");

    await waitFor(() => {
      expect(screen.queryByRole("listbox")).toBeNull();
      expect(document.activeElement).toBe(field());
    });
  });

  it.each([false, true])(
    "closes on Tab without preventing native navigation (shift: %s)",
    async (shiftKey) => {
      render(<Controlled />);

      await openPicker();

      fireEvent.keyDown(field(), { key: "ArrowDown" });

      const allowed = fireEvent.keyDown(field(), {
        key: "Tab",
        shiftKey,
      });

      expect(allowed).toBe(true);
      expect(committed()).toBe("09:07");

      await waitFor(() => {
        expect(screen.queryByRole("listbox")).toBeNull();
      });
    },
  );

  it("closes the picker when typing a new time", async () => {
    render(<Controlled />);

    await openPicker();

    fireEvent.change(field(), {
      target: { value: "14:37" },
    });

    expect(committed()).toBe("14:37");

    await waitFor(() => {
      expect(screen.queryByRole("listbox")).toBeNull();
    });
  });

  it("does not open when disabled", () => {
    render(<Controlled disabled />);

    fireEvent.click(field());
    fireEvent.keyDown(field(), { key: "ArrowDown" });

    expect(field().disabled).toBe(true);
    expect(field().getAttribute("aria-expanded")).toBe("false");
    expect(screen.queryByRole("listbox")).toBeNull();
  });

  it("does not navigate beyond the last option", async () => {
    render(<Controlled initialValue="23:45" />);

    await openPicker();

    fireEvent.keyDown(field(), { key: "ArrowDown" });

    expect(activeOption()).toBe(option("23:45"));
  });

  it("does not navigate before the first option", async () => {
    render(<Controlled initialValue="00:00" />);

    await openPicker();

    fireEvent.keyDown(field(), { key: "ArrowUp" });

    expect(activeOption()).toBe(option("00:00"));
  });
});

describe("TimePicker 12-hour presentation", () => {
  it("converts between 24-hour values and 12-hour presentation", () => {
    expect(formatTimeValue("00:00", "12h")).toBe("12:00 AM");
    expect(formatTimeValue("12:00", "12h")).toBe("12:00 PM");
    expect(formatTimeValue("13:30", "12h")).toBe("1:30 PM");
    expect(formatTimeValue("13:30", "24h")).toBe("13:30");
    expect(to12Hour("00:15")).toEqual({
      hour: 12,
      minute: "15",
      period: "AM",
    });
    expect(from12Hour(12, "00", "AM")).toBe("00:00");
    expect(from12Hour(12, "00", "PM")).toBe("12:00");
    expect(from12Hour(1, "05", "PM")).toBe("13:05");
  });

  it("parses AM and PM entries and still accepts 24-hour entries", () => {
    expect(parseTime("12 am", "12h")).toBe("00:00");
    expect(parseTime("12:30 AM", "12h")).toBe("00:30");
    expect(parseTime("12pm", "12h")).toBe("12:00");
    expect(parseTime("9:15 p", "12h")).toBe("21:15");
    expect(parseTime("0 am", "12h")).toBeNull();
    expect(parseTime("13 pm", "12h")).toBeNull();
    expect(parseTime("14:00", "12h")).toBe("14:00");
    expect(parseTime("9pm", "24h")).toBeNull();
  });

  it("shows the committed value in 12-hour text", () => {
    render(<Controlled initialValue="00:00" format="12h" />);

    expect(field().value).toBe("12:00 AM");

    fireEvent.change(field(), {
      target: { value: "3:45 pm" },
    });

    fireEvent.blur(field());

    expect(committed()).toBe("15:45");
    expect(field().value).toBe("3:45 PM");
  });

  it("selects from the list using 12-hour labels", async () => {
    render(<Controlled format="12h" />);

    await openPicker();

    expect(activeOption()).toBe(option("9:07 AM"));

    fireEvent.click(option("12:15 PM"));

    expect(committed()).toBe("12:15");
    expect(field().value).toBe("12:15 PM");

    await waitFor(() => {
      expect(screen.queryByRole("listbox")).toBeNull();
      expect(document.activeElement).toBe(field());
    });
  });
});
