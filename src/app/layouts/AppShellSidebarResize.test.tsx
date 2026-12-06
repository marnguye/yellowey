import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";

import { AppShell } from "./AppShell";
import { useSidebarLayout } from "./useSidebarLayout";

afterEach(() => {
  cleanup();
  localStorage.clear();
});

function Harness({ disabled = false }: { disabled?: boolean }) {
  const sidebar = useSidebarLayout();

  return (
    <AppShell sidebar={<p>Sidebar</p>} sidebarLayout={sidebar} sidebarResizeDisabled={disabled}>
      <p>Main</p>
      <output data-testid="state">{`${sidebar.layout.width}|${sidebar.resizing}`}</output>
      <button type="button" onClick={sidebar.toggle}>
        Toggle
      </button>
    </AppShell>
  );
}

const shell = () => document.querySelector<HTMLElement>(".app-shell")!;
const handle = () => screen.getByRole("separator", { name: "Resize sidebar" });
const state = () => screen.getByTestId("state").textContent;
const pointer = (x: number) => ({ pointerId: 1, button: 0, isPrimary: true, clientX: x });

it("commits a pointer resize and syncs the separator value", () => {
  render(<Harness />);

  fireEvent.pointerDown(handle(), pointer(248));
  expect(shell().hasAttribute("data-sidebar-resizing")).toBe(true);
  expect(state()).toBe("248|true");

  fireEvent.pointerMove(handle(), pointer(300));
  expect(handle().getAttribute("aria-valuenow")).toBe("300");

  fireEvent.pointerUp(handle(), pointer(300));
  expect(shell().hasAttribute("data-sidebar-resizing")).toBe(false);
  expect(state()).toBe("300|false");
  expect(handle().getAttribute("aria-valuenow")).toBe("300");
});

it("cancels with Escape and restores the starting width", () => {
  render(<Harness />);

  fireEvent.pointerDown(handle(), pointer(248));
  fireEvent.pointerMove(handle(), pointer(320));
  fireEvent.keyDown(window, { key: "Escape" });

  expect(shell().hasAttribute("data-sidebar-resizing")).toBe(false);
  expect(shell().style.getPropertyValue("--sidebar-width")).toBe("248px");
  expect(handle().getAttribute("aria-valuenow")).toBe("248");
  expect(state()).toBe("248|false");

  fireEvent.pointerUp(handle(), pointer(320));
  expect(state()).toBe("248|false");
});

it("cancels on pointer cancel, blur and when resizing becomes disabled", () => {
  const { rerender } = render(<Harness />);

  for (const cancel of [
    () => fireEvent.pointerCancel(handle(), pointer(300)),
    () => fireEvent.blur(window),
  ]) {
    fireEvent.pointerDown(handle(), pointer(248));
    fireEvent.pointerMove(handle(), pointer(300));
    cancel();
    expect(state()).toBe("248|false");
    expect(handle().getAttribute("aria-valuenow")).toBe("248");
  }

  fireEvent.pointerDown(handle(), pointer(248));
  fireEvent.pointerMove(handle(), pointer(300));
  rerender(<Harness disabled />);
  expect(state()).toBe("248|false");
  expect(shell().hasAttribute("data-sidebar-resizing")).toBe(false);
});

it("ignores sidebar toggles while a resize is active", () => {
  render(<Harness />);

  fireEvent.pointerDown(handle(), pointer(248));
  fireEvent.click(screen.getByRole("button", { name: "Toggle" }));
  expect(screen.getByRole("complementary")).toBeTruthy();

  fireEvent.pointerUp(handle(), pointer(248));
  fireEvent.click(screen.getByRole("button", { name: "Toggle" }));
  expect(screen.queryByRole("complementary")).toBeNull();
});

it("removes its global listeners on unmount", () => {
  const remove = vi.spyOn(window, "removeEventListener");
  const { unmount } = render(<Harness />);

  unmount();

  expect(remove).toHaveBeenCalledWith("keydown", expect.any(Function), true);
  remove.mockRestore();
});
