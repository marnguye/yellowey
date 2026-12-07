import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { useState } from "react";
import { afterEach, describe, expect, it } from "vitest";

import { TimePicker } from "./TimePicker";
import { formatTimeValue, from12Hour, parseTime, to12Hour } from "./timeValue";

afterEach(cleanup);

function Controlled() {
  const [value, setValue] = useState("09:07");

  return (
    <>
      <TimePicker label="Starts time" value={value} onChange={setValue} />
      <output>{value}</output>
    </>
  );
}

const committed = () => document.querySelector("output")!.textContent;
const field = () => screen.getByLabelText<HTMLInputElement>("Starts time");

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

  it("commits exact minutes on blur", () => {
    render(<Controlled />);

    fireEvent.change(field(), { target: { value: "1:23" } });
    fireEvent.blur(field());
    expect(committed()).toBe("01:23");
  });

  it("selects a time and restores focus after closing", async () => {
    render(<Controlled />);

    const trigger = screen.getByRole("button", {
      name: "Choose starts time",
    });

    fireEvent.click(trigger);

    fireEvent.click(
      await screen.findByRole("button", {
        name: /^14:45$/,
      }),
    );

    expect(committed()).toBe("14:45");

    await waitFor(() => {
      expect(screen.queryByRole("dialog")).toBeNull();
      expect(document.activeElement).toBe(trigger);
    });
  });

  it("presents one keyboard-navigable list of time choices", async () => {
    render(<Controlled />);

    fireEvent.click(screen.getByRole("button", { name: "Choose starts time" }));

    expect(await screen.findByRole("group", { name: "Available times" })).toBeTruthy();
    expect(screen.getAllByRole("group")).toHaveLength(1);
    expect(screen.getAllByRole("button", { name: /^\d{2}:\d{2}$/ })).toHaveLength(97);
  });

  it("preserves the current time outside quarter-hour intervals", async () => {
    render(<Controlled />);

    fireEvent.click(screen.getByRole("button", { name: "Choose starts time" }));

    const selected = await screen.findByRole("button", {
      name: /^09:07$/,
    });

    expect(selected.getAttribute("aria-pressed")).toBe("true");
    expect(committed()).toBe("09:07");
  });

  it("closes the picker when selecting the current time", async () => {
    render(<Controlled />);

    fireEvent.click(screen.getByRole("button", { name: "Choose starts time" }));

    fireEvent.click(
      await screen.findByRole("button", {
        name: /^09:07$/,
      }),
    );

    expect(committed()).toBe("09:07");

    await waitFor(() => {
      expect(screen.queryByRole("dialog")).toBeNull();
    });
  });

  it("supports keyboard navigation between time options", async () => {
    render(<Controlled />);

    fireEvent.click(screen.getByRole("button", { name: "Choose starts time" }));

    const selected = await screen.findByRole("button", {
      name: /^09:07$/,
    });

    await waitFor(() => {
      expect(document.activeElement).toBe(selected);
    });

    fireEvent.keyDown(selected, { key: "ArrowDown" });

    expect(document.activeElement).toBe(
      screen.getByRole("button", {
        name: /^09:15$/,
      }),
    );
  });
});

describe("TimePicker 12-hour presentation", () => {
  it("converts between 24-hour values and 12-hour presentation", () => {
    expect(formatTimeValue("00:00", "12h")).toBe("12:00 AM");
    expect(formatTimeValue("12:00", "12h")).toBe("12:00 PM");
    expect(formatTimeValue("13:30", "12h")).toBe("1:30 PM");
    expect(formatTimeValue("13:30", "24h")).toBe("13:30");
    expect(to12Hour("00:15")).toEqual({ hour: 12, minute: "15", period: "AM" });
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

  it("shows the committed value in 12-hour text and commits 24-hour values", () => {
    function Twelve() {
      const [value, setValue] = useState("00:00");

      return (
        <>
          <TimePicker label="Starts time" value={value} format="12h" onChange={setValue} />
          <output>{value}</output>
        </>
      );
    }

    render(<Twelve />);

    expect(field().value).toBe("12:00 AM");
    fireEvent.change(field(), { target: { value: "3:45 pm" } });
    fireEvent.blur(field());
    expect(committed()).toBe("15:45");
    expect(field().value).toBe("3:45 PM");
  });

  it("selects from the single list using 12-hour labels", async () => {
    function Twelve() {
      const [value, setValue] = useState("09:07");

      return (
        <>
          <TimePicker label="Starts time" value={value} format="12h" onChange={setValue} />
          <output>{value}</output>
        </>
      );
    }

    render(<Twelve />);
    fireEvent.click(screen.getByRole("button", { name: "Choose starts time" }));
    fireEvent.click(await screen.findByRole("button", { name: /^12:15 PM$/ }));

    expect(committed()).toBe("12:15");
    await waitFor(() =>
      expect(document.activeElement).toBe(
        screen.getByRole("button", { name: "Choose starts time" }),
      ),
    );
  });
});
