import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { useState } from "react";
import { afterEach, expect, it } from "vitest";

import { Select } from "./Select";

afterEach(cleanup);

function Controlled() {
  const [value, setValue] = useState<"one" | "two">("one");

  return (
    <>
      <Select
        label="Amount"
        value={value}
        onChange={setValue}
        showShortcuts
        options={[
          { value: "one", label: "One", shortcut: "1" },
          { value: "two", label: "Two", shortcut: "2" },
        ]}
      />
      <output>{value}</output>
    </>
  );
}

async function open() {
  const trigger = screen.getByRole("combobox", { name: "Amount" });
  fireEvent.keyDown(trigger, { key: "Enter" });

  return { trigger, list: await screen.findByRole("listbox") };
}

it("marks the selected option and selects another", async () => {
  render(<Controlled />);
  await open();

  expect(screen.getByRole("option", { name: "One" }).getAttribute("aria-selected")).toBe("true");
  fireEvent.keyDown(screen.getByRole("option", { name: "Two" }), { key: "Enter" });

  await waitFor(() => expect(screen.queryByRole("listbox")).toBeNull());
  expect(screen.getByText("two", { selector: "output" })).toBeTruthy();
});

it("closes on Escape without changing and restores focus", async () => {
  render(<Controlled />);
  const { trigger, list } = await open();

  fireEvent.keyDown(list, { key: "Escape" });

  await waitFor(() => expect(screen.queryByRole("listbox")).toBeNull());
  expect(document.activeElement).toBe(trigger);
  expect(screen.getByText("one", { selector: "output" })).toBeTruthy();
});

it("selects by shortcut while open", async () => {
  render(<Controlled />);
  const { list } = await open();

  fireEvent.keyDown(list, { key: "2" });

  await waitFor(() => expect(screen.queryByRole("listbox")).toBeNull());
  expect(screen.getByText("two", { selector: "output" })).toBeTruthy();
});

it("renders grouped options with headings and indicators", async () => {
  render(
    <Select
      label="Calendar"
      value="personal"
      onChange={() => undefined}
      options={[
        { value: "personal", label: "Personal", indicator: <span aria-hidden="true">●</span> },
        { value: "work", label: "Work", disabled: true },
      ]}
      groups={[
        {
          label: "On my Mac",
          options: [
            { value: "personal", label: "Personal", indicator: <span aria-hidden="true">●</span> },
          ],
        },
        { label: "name@example.com", options: [{ value: "work", label: "Work", disabled: true }] },
      ]}
    />,
  );

  const trigger = screen.getByRole("combobox", { name: "Calendar" });
  expect(trigger.textContent).toContain("Personal");
  expect(trigger.textContent).not.toContain("name@example.com");
  fireEvent.keyDown(trigger, { key: "Enter" });

  expect(await screen.findByRole("group", { name: "On my Mac" })).toBeTruthy();
  expect(screen.getByRole("group", { name: "name@example.com" })).toBeTruthy();
  expect(screen.getByRole("option", { name: "Work" }).getAttribute("aria-disabled")).toBe("true");
  expect(
    screen.getByRole("option", { name: "Personal" }).querySelector('[aria-hidden="true"]'),
  ).toBeTruthy();
});
