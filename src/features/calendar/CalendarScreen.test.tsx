import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";

import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { createMemoryEventRepository } from "../events/repositories/memoryEventRepository";
import { CalendarScreen } from "./CalendarScreen";

beforeEach(() => {
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

async function selectCalendarView(view: "Day" | "Week" | "Month") {
  const trigger = screen.getByRole("combobox", {
    name: "Calendar view",
  });

  fireEvent.keyDown(trigger, {
    key: "Enter",
  });

  const option = await screen.findByRole("option", {
    name: new RegExp(`^${view}`, "i"),
  });

  fireEvent.keyDown(option, { key: "Enter" });

  await waitFor(() => {
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    expect(trigger.textContent).toContain(view);
  });
}

it("creates an all-day event, opens it across views, edits it, and confirms deletion", async () => {
  render(<CalendarScreen repository={createMemoryEventRepository()} />);

  fireEvent.keyDown(window, { key: "a" });

  expect(document.activeElement).toBe(screen.getByLabelText("Event title"));

  fireEvent.change(screen.getByLabelText("Event title"), {
    target: { value: "Planning days" },
  });

  fireEvent.click(screen.getByRole("switch", { name: "All day" }));

  fireEvent.click(screen.getByRole("button", { name: "Starts date" }));
  fireEvent.click(screen.getByRole("button", { name: "Friday, 4 December 2026" }));
  fireEvent.click(screen.getByRole("button", { name: "Ends date" }));
  fireEvent.click(screen.getByRole("button", { name: "Sunday, 6 December 2026" }));

  fireEvent.change(screen.getByLabelText("Location"), {
    target: { value: "Room 4" },
  });

  fireEvent.change(screen.getByLabelText("Description"), {
    target: { value: "First line\nSecond line" },
  });

  fireEvent.click(screen.getByRole("button", { name: "Create event" }));

  expect(
    await screen.findByRole("heading", {
      name: "Event details",
    }),
  ).toBeTruthy();

  expect(
    screen.getByRole("heading", {
      level: 3,
      name: "Planning days",
    }),
  ).toBeTruthy();

  expect(screen.getByText("Room 4")).toBeTruthy();

  expect(
    screen.getByRole("complementary", {
      name: "Event inspector",
    }).textContent,
  ).toContain("First line\nSecond line");

  fireEvent.keyDown(window, { key: "Escape" });

  const timeline = screen.getByRole("region", {
    name: "Timeline",
  });

  fireEvent.click(timeline.querySelector("button")!);

  expect(
    await screen.findByRole("heading", {
      name: "Event details",
    }),
  ).toBeTruthy();

  fireEvent.keyDown(window, { key: "Escape" });

  await selectCalendarView("Week");

  expect(
    screen.getAllByRole("group", {
      name: /All-day events for/,
    }),
  ).toHaveLength(7);

  expect(
    screen.getAllByRole("button", {
      name: "All day Planning days",
    }),
  ).toHaveLength(3);

  fireEvent.click(
    screen.getAllByRole("button", {
      name: "All day Planning days",
    })[0],
  );

  expect(
    await screen.findByRole("heading", {
      name: "Event details",
    }),
  ).toBeTruthy();

  fireEvent.keyDown(window, { key: "e" });

  expect(screen.getByLabelText<HTMLInputElement>("Event title").value).toBe("Planning days");

  expect(document.activeElement).toBe(screen.getByLabelText("Event title"));

  fireEvent.change(screen.getByLabelText("Event title"), {
    target: { value: "Updated planning" },
  });

  fireEvent.change(screen.getByLabelText("Location"), {
    target: { value: "" },
  });

  fireEvent.change(screen.getByLabelText("Description"), {
    target: { value: "" },
  });

  fireEvent.click(screen.getByRole("button", { name: "Save changes" }));

  expect(
    await screen.findByRole("heading", {
      level: 3,
      name: "Updated planning",
    }),
  ).toBeTruthy();

  expect(screen.queryByText("Room 4")).toBeNull();

  expect(
    screen.getByRole("complementary", {
      name: "Event inspector",
    }).textContent,
  ).not.toContain("First line\nSecond line");

  fireEvent.keyDown(window, { key: "x" });

  expect(screen.getByRole("alert").textContent).toContain("Delete “Updated planning”?");

  expect(document.activeElement).toBe(screen.getByRole("button", { name: "Cancel" }));

  fireEvent.keyDown(window, { key: "Escape" });

  expect(screen.queryByText("Delete “Updated planning”?")).toBeNull();

  fireEvent.click(screen.getByRole("button", { name: "Delete event" }));

  fireEvent.click(screen.getByRole("button", { name: "Delete" }));

  await waitFor(() => {
    expect(
      screen.queryByRole("complementary", {
        name: "Event inspector",
      }),
    ).toBeNull();
  });

  expect(
    screen.queryByRole("button", {
      name: "All day Updated planning",
    }),
  ).toBeNull();
});

it("guards dirty drafts and submits timed events with Ctrl+Enter", async () => {
  render(<CalendarScreen repository={createMemoryEventRepository()} />);

  fireEvent.keyDown(window, { key: "a" });

  const title = screen.getByLabelText("Event title");

  fireEvent.change(title, {
    target: { value: "Timed meeting" },
  });

  fireEvent.keyDown(title, { key: "Escape" });

  expect(screen.getByRole("alert").textContent).toBe("Discard unsaved changes?");

  fireEvent.click(
    screen.getByRole("button", {
      name: "Keep editing",
    }),
  );

  expect(screen.getByLabelText<HTMLInputElement>("Event title").value).toBe("Timed meeting");

  fireEvent.keyDown(screen.getByLabelText("Event title"), {
    key: "Enter",
    ctrlKey: true,
  });

  expect(
    await screen.findByRole("heading", {
      level: 3,
      name: "Timed meeting",
    }),
  ).toBeTruthy();

  expect(
    screen.getByRole("complementary", {
      name: "Event inspector",
    }).textContent,
  ).toContain("09:00");

  fireEvent.keyDown(window, { key: "Escape" });

  await selectCalendarView("Week");

  const timedEvent = screen.getByRole("button", {
    name: /Timed meeting, /,
  });

  fireEvent.click(timedEvent);

  expect(
    await screen.findByRole("heading", {
      level: 3,
      name: "Timed meeting",
    }),
  ).toBeTruthy();

  fireEvent.doubleClick(timedEvent);

  expect(await screen.findByLabelText("Event title")).toBeTruthy();
});

it("opens MonthView events in details and edit modes without creating day events", async () => {
  render(<CalendarScreen repository={createMemoryEventRepository()} />);

  fireEvent.keyDown(window, { key: "a" });

  fireEvent.change(screen.getByLabelText("Event title"), {
    target: { value: "Month event" },
  });

  fireEvent.click(screen.getByRole("button", { name: "Create event" }));

  await screen.findByRole("heading", {
    level: 3,
    name: "Month event",
  });

  fireEvent.keyDown(window, { key: "Escape" });

  const monthView = screen.getByRole("region", {
    name: "Month calendar",
  });

  const eventButton = monthView.querySelector(".month-view__event");

  if (!(eventButton instanceof HTMLButtonElement)) {
    throw new Error("MonthView event button was not rendered.");
  }

  fireEvent.click(eventButton);

  expect(
    await screen.findByRole("heading", {
      level: 3,
      name: "Month event",
    }),
  ).toBeTruthy();

  expect(screen.queryByLabelText("Event title")).toBeNull();

  fireEvent.doubleClick(eventButton);

  expect(await screen.findByLabelText("Event title")).toBeTruthy();

  expect(screen.getByLabelText<HTMLInputElement>("Event title").value).toBe("Month event");
});

it("keeps a clean Escape path and exposes event controls without nested buttons", async () => {
  render(<CalendarScreen repository={createMemoryEventRepository()} />);

  fireEvent.keyDown(window, { key: "a" });

  fireEvent.change(screen.getByLabelText("Event title"), {
    target: { value: "One event" },
  });

  fireEvent.click(screen.getByRole("button", { name: "Create event" }));

  await screen.findByRole("heading", {
    level: 3,
    name: "One event",
  });

  fireEvent.keyDown(window, { key: "Escape" });

  await waitFor(() => {
    expect(
      screen.queryByRole("complementary", {
        name: "Event inspector",
      }),
    ).toBeNull();
  });

  expect(document.activeElement?.getAttribute("aria-pressed")).toBe("true");

  const monthView = screen.getByRole("region", {
    name: "Month calendar",
  });

  expect(monthView.querySelector(".month-view__day button button")).toBeNull();
});

it("switches between calendar views using the dropdown", async () => {
  render(<CalendarScreen repository={createMemoryEventRepository()} />);

  expect(screen.getByRole("region", { name: "Month calendar" })).toBeTruthy();

  await selectCalendarView("Week");

  expect(screen.getByRole("region", { name: "Week calendar" })).toBeTruthy();

  await selectCalendarView("Day");

  expect(screen.getByRole("region", { name: "Day calendar" })).toBeTruthy();

  await selectCalendarView("Month");

  expect(screen.getByRole("region", { name: "Month calendar" })).toBeTruthy();
});

it("selects a calendar view using a shortcut inside the dropdown", async () => {
  render(<CalendarScreen repository={createMemoryEventRepository()} />);

  const trigger = screen.getByRole("combobox", { name: "Calendar view" });

  fireEvent.keyDown(trigger, { key: "Enter" });

  const menu = await screen.findByRole("listbox");

  fireEvent.keyDown(menu, { key: "w" });

  await waitFor(() => {
    expect(screen.queryByRole("listbox")).toBeNull();

    expect(
      screen.getByRole("region", {
        name: "Week calendar",
      }),
    ).toBeTruthy();
  });
});

it("switches calendar views with global Vim shortcuts", () => {
  render(<CalendarScreen repository={createMemoryEventRepository()} />);

  fireEvent.keyDown(window, { key: "d" });

  expect(
    screen.getByRole("region", {
      name: "Day calendar",
    }),
  ).toBeTruthy();

  fireEvent.keyDown(window, { key: "w" });

  expect(
    screen.getByRole("region", {
      name: "Week calendar",
    }),
  ).toBeTruthy();

  fireEvent.keyDown(window, { key: "m" });

  expect(
    screen.getByRole("region", {
      name: "Month calendar",
    }),
  ).toBeTruthy();
});

it("keeps DatePicker Escape and Vim keys inside the picker", async () => {
  render(<CalendarScreen repository={createMemoryEventRepository()} />);

  fireEvent.keyDown(window, { key: "a" });
  fireEvent.click(screen.getByRole("button", { name: "Starts date" }));

  const datePicker = await screen.findByRole("dialog", { name: "Starts date date picker" });
  fireEvent.keyDown(document.activeElement!, { key: "w" });

  expect(screen.getByRole("region", { name: "Month calendar" })).toBeTruthy();
  expect(screen.queryByRole("region", { name: "Week calendar" })).toBeNull();
  expect(datePicker).toBeTruthy();

  fireEvent.keyDown(document.activeElement!, { key: "Escape" });

  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  expect(screen.getByRole("heading", { name: "New event" })).toBeTruthy();
  expect(screen.getByLabelText("Event title")).toBeTruthy();
});

it("does not run global view shortcuts from a date property control", () => {
  render(<CalendarScreen repository={createMemoryEventRepository()} />);

  fireEvent.keyDown(window, { key: "a" });
  const dateTrigger = screen.getByRole("button", { name: "Starts date" });
  dateTrigger.focus();
  fireEvent.keyDown(dateTrigger, { key: "w" });

  expect(screen.getByRole("region", { name: "Month calendar" })).toBeTruthy();
  expect(screen.queryByRole("region", { name: "Week calendar" })).toBeNull();
});

it.each([
  ["d", "Day"],
  ["w", "Week"],
  ["m", "Month"],
])("selects the %s view from the open dropdown", async (shortcut, label) => {
  render(<CalendarScreen repository={createMemoryEventRepository()} />);

  const trigger = screen.getByRole("combobox", { name: "Calendar view" });
  fireEvent.keyDown(trigger, { key: "Enter" });
  const menu = await screen.findByRole("listbox");
  fireEvent.keyDown(menu, { key: shortcut });

  await waitFor(() => {
    expect(screen.queryByRole("listbox")).toBeNull();
    expect(screen.getByRole("region", { name: `${label} calendar` })).toBeTruthy();
  });
});

it("hides and disables view shortcut hints when Vim mode is off", async () => {
  render(<CalendarScreen repository={createMemoryEventRepository()} />);

  fireEvent.click(screen.getByRole("button", { name: "Vim keyboard mode" }));
  const trigger = screen.getByRole("combobox", { name: "Calendar view" });
  expect(trigger.querySelector("kbd")).toBeNull();

  fireEvent.keyDown(trigger, { key: "Enter" });
  const menu = await screen.findByRole("listbox");
  expect(menu.querySelector("kbd")).toBeNull();

  fireEvent.keyDown(menu, { key: "w" });
  expect(screen.getByRole("listbox")).toBe(menu);
  expect(screen.getByRole("option", { name: "Month" }).getAttribute("aria-selected")).toBe("true");
});

it("switches to custom day ranges with number shortcuts", () => {
  render(<CalendarScreen repository={createMemoryEventRepository()} />);

  for (const count of [2, 3, 4, 5, 6]) {
    fireEvent.keyDown(window, { key: String(count) });

    expect(screen.getByRole("region", { name: `${count} day calendar` })).toBeTruthy();
    expect(screen.getAllByRole("group", { name: /All-day events for/ })).toHaveLength(count);
  }
});

it("creates an event from a tapped time slot", () => {
  render(<CalendarScreen repository={createMemoryEventRepository()} />);

  fireEvent.keyDown(window, { key: "d" });
  const column = document.querySelector('[data-gesture="slot"]')!;
  fireEvent.pointerDown(column, { pointerType: "touch", pointerId: 1, clientX: 100 });
  fireEvent.pointerUp(column, { pointerType: "touch", pointerId: 1, clientX: 100 });
  fireEvent.click(screen.getByRole("button", { name: /^New event on / }));

  expect(screen.getByLabelText<HTMLInputElement>("Starts time").value).toBe("00:00");
});

it("submits a draft only once", async () => {
  render(<CalendarScreen repository={createMemoryEventRepository()} />);

  fireEvent.keyDown(window, { key: "a" });
  fireEvent.change(screen.getByLabelText("Event title"), { target: { value: "Once" } });
  const form = screen.getByLabelText("Event title").closest("form")!;
  act(() => {
    form.requestSubmit();
    form.requestSubmit();
  });

  await screen.findByRole("heading", { name: "Event details" });
  expect(screen.getByRole("region", { name: "Timeline" }).querySelectorAll("li")).toHaveLength(1);
});

function stubCompactLayout() {
  vi.stubGlobal("matchMedia", () => ({
    matches: true,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  }));
}

it("shows the floating create button on compact layouts and hides it while editing", () => {
  stubCompactLayout();
  render(<CalendarScreen repository={createMemoryEventRepository()} />);

  const fabs = () => document.querySelectorAll('button[aria-label="New event"]');
  expect(fabs()).toHaveLength(1);

  fireEvent.click(fabs()[0]);
  expect(screen.getByLabelText("Event title")).toBeTruthy();
  expect(fabs()).toHaveLength(0);
});

it("opens event actions after a long press on an event", async () => {
  render(<CalendarScreen repository={createMemoryEventRepository()} />);
  fireEvent.keyDown(window, { key: "a" });
  fireEvent.change(screen.getByLabelText("Event title"), { target: { value: "Held" } });
  fireEvent.click(screen.getByRole("button", { name: "Create event" }));
  await screen.findByRole("heading", { name: "Event details" });
  fireEvent.keyDown(window, { key: "Escape" });

  vi.useFakeTimers();
  const event = document.querySelector('[data-gesture="event"]')!;
  fireEvent.pointerDown(event, { pointerType: "touch", pointerId: 1, clientX: 100 });
  act(() => {
    vi.advanceTimersByTime(600);
  });
  fireEvent.pointerUp(event, { pointerType: "touch", pointerId: 1, clientX: 100 });
  act(() => {
    vi.advanceTimersByTime(400);
  });
  vi.useRealTimers();

  fireEvent.click(await screen.findByRole("menuitem", { name: "Delete" }));
  expect((await screen.findByRole("alert")).textContent).toContain("Delete “Held”?");
});
