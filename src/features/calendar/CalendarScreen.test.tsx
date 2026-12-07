import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";

import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { createMemoryEventRepository } from "../events/repositories/memoryEventRepository";
import { PreferencesProvider } from "../../app/preferences/PreferencesProvider";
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

afterEach(async () => {
  cleanup();
  await new Promise((resolve) => setTimeout(resolve));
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

const overlay = () =>
  screen.queryByRole("dialog", { name: /^(New event|Edit event|Event details)$/ });

const findDetails = () => screen.findByRole("dialog", { name: "Event details" });

async function saveAndReopen(button: string, title: string) {
  fireEvent.click(screen.getByRole("button", { name: button }));
  await waitFor(() => expect(overlay()).toBeNull());
  const timeline = screen.getByRole("region", { name: "Timeline" });
  fireEvent.click(within(timeline).getByText(title).closest("button")!);

  return findDetails();
}

it("creates an all-day event, opens it across views, edits it, and confirms deletion", async () => {
  render(
    <PreferencesProvider>
      <CalendarScreen repository={createMemoryEventRepository()} />
    </PreferencesProvider>,
  );

  fireEvent.keyDown(window, { key: "a" });

  expect(document.activeElement).toBe(screen.getByLabelText("Event title"));

  fireEvent.change(screen.getByLabelText("Event title"), {
    target: { value: "Planning days" },
  });

  fireEvent.click(screen.getByRole("switch", { name: "All day" }));

  fireEvent.click(screen.getByRole("button", { name: "Starts date" }));
  fireEvent.click(
    within(screen.getByRole("dialog", { name: "Starts date date picker" })).getByRole("button", {
      name: "Friday, 04.12.2026",
    }),
  );
  fireEvent.click(screen.getByRole("button", { name: "Ends date" }));
  fireEvent.click(
    within(screen.getByRole("dialog", { name: "Ends date date picker" })).getByRole("button", {
      name: "Sunday, 06.12.2026",
    }),
  );

  fireEvent.change(screen.getByLabelText("Location"), {
    target: { value: "Room 4" },
  });

  fireEvent.change(screen.getByLabelText("Description"), {
    target: { value: "First line\nSecond line" },
  });

  const created = await saveAndReopen("Create event", "Planning days");

  expect(within(created).getByRole("heading", { name: "Planning days" })).toBeTruthy();
  expect(within(created).getByText("Room 4")).toBeTruthy();
  expect(created.textContent).toContain("First line\nSecond line");

  fireEvent.keyDown(window, { key: "Escape" });

  const timeline = screen.getByRole("region", {
    name: "Timeline",
  });

  fireEvent.click(timeline.querySelector("[data-timeline-event]")!);

  expect(await findDetails()).toBeTruthy();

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

  expect(await findDetails()).toBeTruthy();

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

  const updated = await saveAndReopen("Save changes", "Updated planning");

  expect(within(updated).queryByText("Room 4")).toBeNull();
  expect(updated.textContent).not.toContain("First line\nSecond line");

  fireEvent.keyDown(window, { key: "x" });

  expect(screen.getByRole("alert").textContent).toContain("Delete “Updated planning”?");

  expect(document.activeElement).toBe(screen.getByRole("button", { name: "Cancel" }));

  fireEvent.keyDown(window, { key: "Escape" });

  expect(screen.queryByText("Delete “Updated planning”?")).toBeNull();

  fireEvent.click(screen.getByRole("button", { name: "Delete event" }));

  fireEvent.click(screen.getByRole("button", { name: "Delete" }));

  await waitFor(() => expect(overlay()).toBeNull());

  expect(
    screen.queryByRole("button", {
      name: "All day Updated planning",
    }),
  ).toBeNull();
});

it("discards a dirty draft on Escape and submits timed events with Ctrl+Enter", async () => {
  render(
    <PreferencesProvider>
      <CalendarScreen repository={createMemoryEventRepository()} />
    </PreferencesProvider>,
  );

  fireEvent.keyDown(window, { key: "a" });
  fireEvent.change(screen.getByLabelText("Event title"), { target: { value: "Thrown away" } });
  fireEvent.keyDown(screen.getByLabelText("Event title"), { key: "Escape" });

  expect(overlay()).toBeNull();
  expect(screen.queryByText("Thrown away")).toBeNull();

  fireEvent.keyDown(window, { key: "a" });
  const title = screen.getByLabelText<HTMLInputElement>("Event title");
  expect(title.value).toBe("");
  fireEvent.change(title, { target: { value: "Timed meeting" } });
  fireEvent.keyDown(title, { key: "Enter", ctrlKey: true });
  await waitFor(() => expect(overlay()).toBeNull());

  await selectCalendarView("Week");

  const timedEvent = screen.getByRole("button", {
    name: /Timed meeting, /,
  });

  fireEvent.click(timedEvent);

  expect((await findDetails()).textContent).toContain("09:00");

  fireEvent.doubleClick(timedEvent);

  expect(await screen.findByLabelText("Event title")).toBeTruthy();
});

it("opens MonthView events in details and edit modes without creating day events", async () => {
  render(
    <PreferencesProvider>
      <CalendarScreen repository={createMemoryEventRepository()} />
    </PreferencesProvider>,
  );

  fireEvent.keyDown(window, { key: "a" });

  fireEvent.change(screen.getByLabelText("Event title"), {
    target: { value: "Month event" },
  });

  fireEvent.click(screen.getByRole("button", { name: "Create event" }));
  await waitFor(() => expect(overlay()).toBeNull());

  const monthView = screen.getByRole("region", {
    name: "Month calendar",
  });

  const eventButton = monthView.querySelector(".month-view__event");

  if (!(eventButton instanceof HTMLButtonElement)) {
    throw new Error("MonthView event button was not rendered.");
  }

  fireEvent.click(eventButton);

  expect(await findDetails()).toBeTruthy();

  expect(screen.queryByLabelText("Event title")).toBeNull();

  fireEvent.doubleClick(eventButton);

  expect(await screen.findByLabelText("Event title")).toBeTruthy();

  expect(screen.getByLabelText<HTMLInputElement>("Event title").value).toBe("Month event");
});

it("keeps a clean Escape path and exposes event controls without nested buttons", async () => {
  render(
    <PreferencesProvider>
      <CalendarScreen repository={createMemoryEventRepository()} />
    </PreferencesProvider>,
  );

  fireEvent.keyDown(window, { key: "a" });

  fireEvent.change(screen.getByLabelText("Event title"), {
    target: { value: "One event" },
  });

  fireEvent.click(screen.getByRole("button", { name: "Create event" }));
  await waitFor(() => expect(overlay()).toBeNull());

  await waitFor(() => expect(document.activeElement?.getAttribute("data-gesture")).toBe("event"));

  const monthView = screen.getByRole("region", {
    name: "Month calendar",
  });

  expect(monthView.querySelector(".month-view__day button button")).toBeNull();
});

it("switches between calendar views using the dropdown", async () => {
  render(
    <PreferencesProvider>
      <CalendarScreen repository={createMemoryEventRepository()} />
    </PreferencesProvider>,
  );

  expect(screen.getByRole("region", { name: "Month calendar" })).toBeTruthy();

  await selectCalendarView("Week");

  expect(screen.getByRole("region", { name: "Week calendar" })).toBeTruthy();

  await selectCalendarView("Day");

  expect(screen.getByRole("region", { name: "Day calendar" })).toBeTruthy();

  await selectCalendarView("Month");

  expect(screen.getByRole("region", { name: "Month calendar" })).toBeTruthy();
});

it("selects a calendar view using a shortcut inside the dropdown", async () => {
  render(
    <PreferencesProvider>
      <CalendarScreen repository={createMemoryEventRepository()} />
    </PreferencesProvider>,
  );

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
  render(
    <PreferencesProvider>
      <CalendarScreen repository={createMemoryEventRepository()} />
    </PreferencesProvider>,
  );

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
  render(
    <PreferencesProvider>
      <CalendarScreen repository={createMemoryEventRepository()} />
    </PreferencesProvider>,
  );

  fireEvent.keyDown(window, { key: "a" });
  fireEvent.click(screen.getByRole("button", { name: "Starts date" }));

  const datePicker = await screen.findByRole("dialog", { name: "Starts date date picker" });
  fireEvent.keyDown(document.activeElement!, { key: "w" });

  expect(screen.getByRole("region", { name: "Month calendar" })).toBeTruthy();
  expect(screen.queryByRole("region", { name: "Week calendar" })).toBeNull();
  expect(datePicker).toBeTruthy();

  fireEvent.keyDown(document.activeElement!, { key: "Escape" });

  await waitFor(() =>
    expect(screen.queryByRole("dialog", { name: "Starts date date picker" })).toBeNull(),
  );
  expect(screen.getByRole("dialog", { name: "New event" })).toBeTruthy();
  expect(screen.getByLabelText("Event title")).toBeTruthy();
});

it("does not run global view shortcuts from a date property control", () => {
  render(
    <PreferencesProvider>
      <CalendarScreen repository={createMemoryEventRepository()} />
    </PreferencesProvider>,
  );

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
  render(
    <PreferencesProvider>
      <CalendarScreen repository={createMemoryEventRepository()} />
    </PreferencesProvider>,
  );

  const trigger = screen.getByRole("combobox", { name: "Calendar view" });
  fireEvent.keyDown(trigger, { key: "Enter" });
  const menu = await screen.findByRole("listbox");
  fireEvent.keyDown(menu, { key: shortcut });

  await waitFor(() => {
    expect(screen.queryByRole("listbox")).toBeNull();
    expect(screen.getByRole("region", { name: `${label} calendar` })).toBeTruthy();
  });
});

it("selects a custom day view by typing its two-key shortcut in the dropdown", async () => {
  render(
    <PreferencesProvider>
      <CalendarScreen repository={createMemoryEventRepository()} />
    </PreferencesProvider>,
  );

  fireEvent.keyDown(screen.getByRole("combobox", { name: "Calendar view" }), { key: "Enter" });
  const menu = await screen.findByRole("listbox");
  fireEvent.keyDown(menu, { key: "g" });
  fireEvent.keyDown(menu, { key: "4" });

  expect(screen.getByRole("region", { name: "4 day calendar" })).toBeTruthy();
});

it("hides and disables view shortcut hints when Vim mode is off", async () => {
  render(
    <PreferencesProvider>
      <CalendarScreen repository={createMemoryEventRepository()} />
    </PreferencesProvider>,
  );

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

it("switches to custom day ranges with g and a number", () => {
  render(
    <PreferencesProvider>
      <CalendarScreen repository={createMemoryEventRepository()} />
    </PreferencesProvider>,
  );

  for (const count of [2, 3, 4, 5, 6]) {
    fireEvent.keyDown(window, { key: "g" });
    fireEvent.keyDown(window, { key: String(count) });

    expect(screen.getByRole("region", { name: `${count} day calendar` })).toBeTruthy();
    expect(screen.getAllByRole("group", { name: /All-day events for/ })).toHaveLength(count);
  }
});

it("creates an event from a tapped time slot", () => {
  render(
    <PreferencesProvider>
      <CalendarScreen repository={createMemoryEventRepository()} />
    </PreferencesProvider>,
  );

  fireEvent.keyDown(window, { key: "d" });
  const column = document.querySelector('[data-pager-current] [data-gesture="slot"]')!;
  fireEvent.pointerDown(column, { pointerType: "touch", pointerId: 1, clientX: 100 });
  fireEvent.pointerUp(column, { pointerType: "touch", pointerId: 1, clientX: 100 });
  fireEvent.click(screen.getByRole("button", { name: /^New event on / }));

  expect(screen.getByLabelText<HTMLInputElement>("Starts time").value).toBe("00:00");
});

it("submits a draft only once", async () => {
  render(
    <PreferencesProvider>
      <CalendarScreen repository={createMemoryEventRepository()} />
    </PreferencesProvider>,
  );

  fireEvent.keyDown(window, { key: "a" });
  fireEvent.change(screen.getByLabelText("Event title"), { target: { value: "Once" } });
  const form = screen.getByLabelText("Event title").closest("form")!;
  act(() => {
    form.requestSubmit();
    form.requestSubmit();
  });

  await waitFor(() => expect(overlay()).toBeNull());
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
  render(
    <PreferencesProvider>
      <CalendarScreen repository={createMemoryEventRepository()} />
    </PreferencesProvider>,
  );

  const fabs = () => document.querySelectorAll('button[aria-label="New event"]');
  expect(fabs()).toHaveLength(1);

  fireEvent.click(fabs()[0]);
  expect(screen.getByLabelText("Event title")).toBeTruthy();
  expect(fabs()).toHaveLength(0);
});

it("opens event actions after a long press on an event", async () => {
  render(
    <PreferencesProvider>
      <CalendarScreen repository={createMemoryEventRepository()} />
    </PreferencesProvider>,
  );
  fireEvent.keyDown(window, { key: "a" });
  fireEvent.change(screen.getByLabelText("Event title"), { target: { value: "Held" } });
  fireEvent.click(screen.getByRole("button", { name: "Create event" }));
  await waitFor(() => expect(overlay()).toBeNull());

  vi.useFakeTimers();
  const event = document.querySelector('[data-pager-current] [data-gesture="event"]')!;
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

async function renderWithEvent() {
  const repository = createMemoryEventRepository();
  await repository.create({
    title: "Stored",
    startsAt: new Date(2026, 11, 7, 9).toISOString(),
    endsAt: new Date(2026, 11, 7, 10).toISOString(),
  });
  const update = vi.spyOn(repository, "update");
  const create = vi.spyOn(repository, "create");
  render(
    <PreferencesProvider>
      <CalendarScreen repository={repository} />
    </PreferencesProvider>,
  );
  const timeline = screen.getByRole("region", { name: "Timeline" });
  await waitFor(() => expect(timeline.querySelector("[data-timeline-event]")).toBeTruthy());

  return { repository, update, create, row: timeline.querySelector("[data-timeline-event]")! };
}

async function clickOutside() {
  await act(() => new Promise<void>((resolve) => setTimeout(resolve)));
  fireEvent.pointerDown(document.body, { button: 0, pointerType: "mouse" });
  fireEvent.click(document.body);
}

it("discards a new draft on an outside click without writing", async () => {
  const { create } = await renderWithEvent();

  fireEvent.keyDown(window, { key: "a" });
  fireEvent.change(screen.getByLabelText("Event title"), { target: { value: "Draft" } });
  await clickOutside();

  expect(overlay()).toBeNull();
  expect(create).not.toHaveBeenCalled();
});

it("keeps the stored event when edits are dismissed by an outside click", async () => {
  const { repository, update, row } = await renderWithEvent();

  fireEvent.click(row);
  fireEvent.click(screen.getByRole("button", { name: "Edit event" }));
  fireEvent.change(screen.getByLabelText("Event title"), { target: { value: "Changed" } });
  await clickOutside();

  expect(overlay()).toBeNull();
  expect(update).not.toHaveBeenCalled();
  expect((await repository.list())[0].title).toBe("Stored");
});

it("shows a live draft block while creating and removes it on cancel", () => {
  render(
    <PreferencesProvider>
      <CalendarScreen repository={createMemoryEventRepository()} />
    </PreferencesProvider>,
  );

  fireEvent.keyDown(window, { key: "w" });
  fireEvent.keyDown(window, { key: "a" });
  const draft = () => document.querySelector("[data-pager-current] [data-event-draft]");

  expect(draft()?.textContent).toContain("New event");
  fireEvent.change(screen.getByLabelText("Event title"), { target: { value: "Standup" } });
  expect(draft()?.textContent).toContain("Standup");

  fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
  expect(draft()).toBeNull();
});

it("opens details from the Timeline, edits in the same overlay and restores focus", async () => {
  const { row } = await renderWithEvent();

  fireEvent.click(row);
  const surface = await findDetails();
  expect(document.activeElement && surface.contains(document.activeElement)).toBe(true);

  fireEvent.keyDown(document.activeElement!, { key: "e" });
  expect(screen.getByRole("dialog", { name: "Edit event" })).toBe(surface);
  expect(document.activeElement).toBe(screen.getByLabelText("Event title"));
  expect(screen.getByText("Insert", { exact: false })).toBeTruthy();

  fireEvent.keyDown(document.activeElement!, { key: "Escape" });
  await waitFor(() => expect(document.activeElement).toBe(row));
  expect(screen.getByText("Normal", { exact: false })).toBeTruthy();
});

it("keeps the editor and its values when saving fails", async () => {
  const { create } = await renderWithEvent();
  create.mockRejectedValueOnce(new Error("disk"));

  fireEvent.keyDown(window, { key: "a" });
  fireEvent.change(screen.getByLabelText("Event title"), { target: { value: "Retry me" } });
  fireEvent.click(screen.getByRole("button", { name: "Create event" }));

  expect(await screen.findByRole("alert")).toBeTruthy();
  expect(screen.getByLabelText<HTMLInputElement>("Event title").value).toBe("Retry me");
});

it("blocks dismissal while a save is in flight", async () => {
  const { create } = await renderWithEvent();
  create.mockReturnValueOnce(new Promise(() => {}));

  fireEvent.keyDown(window, { key: "a" });
  fireEvent.change(screen.getByLabelText("Event title"), { target: { value: "Slow" } });
  fireEvent.click(screen.getByRole("button", { name: "Create event" }));
  await clickOutside();
  fireEvent.keyDown(document.activeElement ?? document.body, { key: "Escape" });

  expect(overlay()).not.toBeNull();
  expect(create).toHaveBeenCalledTimes(1);
});

it("uses a sheet dialog with the same editor on compact layouts", () => {
  stubCompactLayout();
  render(
    <PreferencesProvider>
      <CalendarScreen repository={createMemoryEventRepository()} />
    </PreferencesProvider>,
  );

  fireEvent.click(document.querySelector('button[aria-label="New event"]')!);

  const sheet = screen.getByRole("dialog", { name: "New event" });
  expect(sheet.className).toContain("ds-sheet-enter");
  expect(sheet.contains(screen.getByLabelText("Event title"))).toBe(true);
});
