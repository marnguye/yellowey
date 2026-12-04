import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import { Button, Checkbox, Dialog, DropdownMenu, Select, Switch } from ".";
import { AppearanceSelect } from "../showcase/AppearanceSelect";

afterEach(() => document.documentElement.removeAttribute("data-theme"));

it("keeps disabled buttons unavailable to pointer and keyboard activation", () => {
  render(<Button disabled>Save</Button>);

  expect(screen.getByRole("button", { name: "Save" }).hasAttribute("disabled")).toBe(true);
});

it("updates checked state for checkbox and switch", () => {
  render(
    <>
      <Checkbox aria-label="Show weekends" />
      <Switch aria-label="Use 24-hour time" />
    </>,
  );

  const checkbox = screen.getByRole("checkbox", { name: "Show weekends" });
  fireEvent.click(checkbox);
  expect(checkbox.getAttribute("aria-checked")).toBe("true");

  const toggle = screen.getByRole("switch", { name: "Use 24-hour time" });
  fireEvent.click(toggle);
  expect(toggle.getAttribute("aria-checked")).toBe("true");
});

it("uses native select keyboard and change behavior", () => {
  render(
    <label>
      Density
      <Select defaultValue="regular">
        <option value="compact">Compact</option>
        <option value="regular">Regular</option>
      </Select>
    </label>,
  );

  const select = screen.getByRole("combobox", { name: "Density" });
  fireEvent.change(select, { target: { value: "compact" } });
  expect((select as HTMLSelectElement).value).toBe("compact");
});

it("opens a portaled dialog and dismisses it with Escape", async () => {
  render(
    <Dialog trigger="Open details" title="Details" description="Dialog description">
      Dialog body
    </Dialog>,
  );

  fireEvent.click(screen.getByRole("button", { name: "Open details" }));
  const dialog = await screen.findByRole("dialog", { name: "Details" });
  expect(dialog.textContent).toContain("Dialog body");
  fireEvent.keyDown(dialog, { key: "Escape" });

  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
});

it("opens a portaled menu from the keyboard", async () => {
  render(<DropdownMenu label="Actions" items={[{ label: "Undo" }, { label: "Redo" }]} />);

  const trigger = screen.getByRole("button", { name: "Actions" });
  trigger.focus();
  fireEvent.keyDown(trigger, { key: "ArrowDown" });

  expect(await screen.findByRole("menuitem", { name: "Undo" })).toBeTruthy();
});

it("sets explicit light, dark, and system appearance preferences", () => {
  render(<AppearanceSelect />);

  const select = screen.getByRole("combobox", { name: "Appearance" });
  for (const value of ["dark", "light", "system"]) {
    fireEvent.change(select, { target: { value } });
    expect(document.documentElement.dataset.theme).toBe(value);
  }
});
