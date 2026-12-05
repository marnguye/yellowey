import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";

import { createMemoryEventRepository } from "../events/repositories/memoryEventRepository";
import { CalendarScreen } from "./CalendarScreen";

afterEach(cleanup);

function title() {
  return screen.getByLabelText<HTMLInputElement>("Event title");
}

it("keeps the draft after a failed save, blocks duplicates and allows retry", async () => {
  const repository = createMemoryEventRepository();
  let fail: (error: Error) => void = () => undefined;
  const create = vi.spyOn(repository, "create").mockImplementationOnce(
    () =>
      new Promise((_resolve, reject) => {
        fail = reject;
      }),
  );
  render(<CalendarScreen repository={repository} />);

  fireEvent.keyDown(window, { key: "a" });
  fireEvent.change(title(), { target: { value: "Dentist" } });
  fireEvent.click(screen.getByRole("button", { name: "Create event" }));

  const pending = screen.getByRole<HTMLButtonElement>("button", { name: "Saving…" });
  expect(pending.disabled).toBe(true);
  fireEvent.submit(pending.closest("form")!);
  fireEvent.click(screen.getByRole("button", { name: "Close event editor" }));
  await vi.waitFor(() => expect(create).toHaveBeenCalledTimes(1));
  expect(title().value).toBe("Dentist");

  fail(new Error("Unable to access the event database."));

  expect((await screen.findByRole("alert")).textContent).toContain("Unable to access");
  expect(title().value).toBe("Dentist");

  fireEvent.click(screen.getByRole("button", { name: "Create event" }));

  expect(await screen.findByRole("heading", { name: "Event details" })).toBeTruthy();
  expect(create).toHaveBeenCalledTimes(2);
});

it("keeps the event visible when deleting fails", async () => {
  const repository = createMemoryEventRepository();
  vi.spyOn(repository, "delete").mockRejectedValue(new Error("Disk full"));
  render(<CalendarScreen repository={repository} />);

  fireEvent.keyDown(window, { key: "a" });
  fireEvent.change(title(), { target: { value: "Dentist" } });
  fireEvent.click(screen.getByRole("button", { name: "Create event" }));
  fireEvent.click(await screen.findByRole("button", { name: "Delete event" }));
  fireEvent.click(screen.getByRole("button", { name: "Delete" }));

  expect(await screen.findByText("Disk full")).toBeTruthy();
  expect(screen.getByRole("heading", { level: 3, name: "Dentist" })).toBeTruthy();
});

it("offers a retry when storage cannot be opened", async () => {
  const repository = createMemoryEventRepository();
  vi.spyOn(repository, "list").mockRejectedValueOnce(new Error("Unable to open."));
  render(<CalendarScreen repository={repository} />);

  fireEvent.click(await screen.findByRole("button", { name: "Try again" }));

  await vi.waitFor(() => expect(screen.queryByRole("button", { name: "Try again" })).toBeNull());
});
