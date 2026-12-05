import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { useState } from "react";
import { afterEach, describe, expect, it } from "vitest";

import { TimePicker } from "./TimePicker";
import { parseTime } from "./timeValue";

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

  it("selects from the popover and restores focus", async () => {
    render(<Controlled />);
    const trigger = screen.getByRole("button", { name: "Choose starts time" });

    fireEvent.click(trigger);
    fireEvent.click(await screen.findByRole("button", { name: "Hour 14" }));
    expect(committed()).toBe("14:07");

    fireEvent.click(screen.getByRole("button", { name: "Minute 45" }));
    expect(committed()).toBe("14:45");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(document.activeElement).toBe(trigger);
  });
});
