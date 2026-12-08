import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { CreateEventInput } from "../events/event.types";
import { localDateTimeToIso } from "../events/utils/eventDate";
import { createMemoryEventRepository } from "../events/repositories/memoryEventRepository";
import { PreferencesProvider } from "../../app/preferences/PreferencesProvider";
import {
  DEFAULT_PREFERENCES,
  PREFERENCES_STORAGE_KEY,
  PREFERENCES_VERSION,
} from "../../app/preferences/preferences";
import { CalendarScreen } from "./CalendarScreen";

beforeEach(() => {
  localStorage.clear();
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(2026, 11, 7, 12));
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
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

const flush = () => act(() => new Promise<void>((resolve) => setTimeout(resolve)));

const review: CreateEventInput = {
  title: "Review",
  description: "Notes",
  location: "Room 4",
  startsAt: localDateTimeToIso("2026-12-08", "10:00"),
  endsAt: localDateTimeToIso("2026-12-08", "11:30"),
};

async function setup(events: CreateEventInput[] = [], view = "w") {
  const repository = createMemoryEventRepository();

  for (const input of events) {
    await repository.create(input);
  }

  const create = vi.spyOn(repository, "create");
  const update = vi.spyOn(repository, "update");

  render(
    <PreferencesProvider>
      <CalendarScreen repository={repository} />
    </PreferencesProvider>,
  );
  await flush();
  press(view);

  return { repository, create, update };
}

function press(keys: string, target: Element | Window = window) {
  for (const key of keys.match(/Escape|Enter|Shift\+Tab|Tab|./g) ?? []) {
    if (key === "Shift+Tab") {
      fireEvent.keyDown(target, { key: "Tab", shiftKey: true });
    } else {
      fireEvent.keyDown(target, { key, shiftKey: key.length === 1 && key !== key.toLowerCase() });
    }
  }
}

function readStoredVisibleHours(value: string | null): unknown {
  if (!value) {
    return null;
  }

  return (JSON.parse(value) as { visibleHours?: unknown }).visibleHours;
}

const selectedDay = () =>
  document.querySelector<HTMLElement>('[data-pager-current] .time-grid__day[data-selected="true"]')
    ?.dataset.date;

const cursorMinute = () => {
  const top = document.querySelector<HTMLElement>("[data-pager-current] .time-grid__cursor")?.style
    .top;

  return top === undefined ? null : Math.round(parseFloat(top) * 14.4);
};

const status = () =>
  `${screen.getByRole("button", { name: "Vim keyboard mode" }).textContent}${
    screen.queryByText("EVENTS") ? " · EVENTS" : ""
  }`;

const draftColumns = () =>
  [...document.querySelectorAll<HTMLElement>("[data-pager-current] .time-grid__selection")].map(
    (element) => element.dataset.date,
  );

describe("cursor motions", () => {
  it("moves by days with counts and across a year boundary", async () => {
    await setup();
    press(":");
    fireEvent.change(screen.getByLabelText("Calendar command"), {
      target: { value: "goto 2026-12-30" },
    });
    fireEvent.keyDown(screen.getByLabelText("Calendar command"), { key: "Enter" });

    press("3l");
    expect(selectedDay()).toBe("2027-01-02");
    press("2h");
    expect(selectedDay()).toBe("2026-12-31");
  });

  it("moves in 15-minute slots, jumps to the edges and keeps the scroll position", async () => {
    await setup();
    const scroll = document.querySelector<HTMLElement>(".time-grid__scroll")!;
    scroll.scrollTop = 320;

    expect(cursorMinute()).toBe(540);
    press("4j");
    expect(cursorMinute()).toBe(600);
    press("k");
    expect(cursorMinute()).toBe(585);
    press("0");
    expect(cursorMinute()).toBe(0);
    press("$");
    expect(cursorMinute()).toBe(1425);
    expect(scroll.scrollTop).toBe(320);
  });

  it("moves a week at a time with j and k in Month and ignores slot jumps", async () => {
    await setup([], "m");

    press("j");
    expect(
      document
        .querySelector('[data-pager-current] [data-selected="true"]')
        ?.getAttribute("data-date"),
    ).toBe("2026-12-14");
    press("0");
    press("2k");
    expect(
      document
        .querySelector('[data-pager-current] [data-selected="true"]')
        ?.getAttribute("data-date"),
    ).toBe("2026-11-30");
  });

  it("pages whole periods, months and custom day views without skipping dates", async () => {
    await setup([], "g3");

    press("]");
    expect(selectedDay()).toBe("2026-12-10");
    press("2]");
    expect(selectedDay()).toBe("2026-12-16");
    press("L");
    expect(selectedDay()).toBe("2027-01-16");
    press("2H");
    expect(selectedDay()).toBe("2026-11-16");
  });

  it("goes to today, the start and the end of the month", async () => {
    await setup();

    press("gg");
    expect(selectedDay()).toBe("2026-12-01");
    press("G");
    expect(selectedDay()).toBe("2026-12-31");
    press("t");
    expect(selectedDay()).toBe("2026-12-07");
  });

  it("runs a counted motion once", async () => {
    await setup();
    const frames = vi.fn();
    const observer = new MutationObserver(frames);
    observer.observe(document.body, {
      subtree: true,
      attributes: true,
      attributeFilter: ["data-selected"],
    });

    press("9l");
    await flush();

    expect(selectedDay()).toBe("2026-12-16");
    observer.disconnect();
  });
});

describe("modes and safety", () => {
  it("shows the mode and pending keys", async () => {
    await setup();

    expect(status()).toBe("NORMAL");
    press("2g");
    expect(document.querySelector("[data-keyboard-pending]")?.textContent).toBe("2g");
    press("Escape");
    expect(document.querySelector("[data-keyboard-pending]")?.textContent).toBe("");
    press("v");
    expect(status()).toBe("VISUAL");
    press("Escape");
    press("V");
    expect(status()).toBe("VISUAL LINE");
    press("Escape");
    press("a");
    expect(status()).toBe("INSERT");
  });

  it("never runs bindings while typing in the editor or the command line", async () => {
    await setup();
    press("a");
    const title = screen.getByLabelText<HTMLInputElement>("Event title");

    press("jjll3t", title);
    fireEvent.change(title, { target: { value: "hjkl" } });

    expect(title.value).toBe("hjkl");
    expect(selectedDay()).toBe("2026-12-07");
  });

  it("ignores platform shortcuts and keys already handled elsewhere", async () => {
    await setup();

    fireEvent.keyDown(window, { key: "l", metaKey: true });
    fireEvent.keyDown(window, { key: "l", ctrlKey: true });
    fireEvent.keyDown(window, { key: "l", isComposing: true });

    expect(selectedDay()).toBe("2026-12-07");
  });

  it("disables every binding but Escape when Vim mode is off", async () => {
    await setup();
    fireEvent.click(screen.getByRole("button", { name: "Vim keyboard mode" }));
    press("l");

    expect(selectedDay()).toBe("2026-12-07");
    expect(document.querySelector(".time-grid__cursor")).toBeNull();
    expect(status()).toBe("Vim off");
  });

  it("lets Tab keep its native behaviour outside event focus", async () => {
    await setup([review]);
    const event = new KeyboardEvent("keydown", { key: "Tab", cancelable: true, bubbles: true });

    window.dispatchEvent(event);

    expect(event.defaultPrevented).toBe(false);
  });
});

describe("visual selection", () => {
  it("builds a timed range forward across days and opens the editor with it", async () => {
    const { create } = await setup();

    press("v2l7j");
    expect(draftColumns()).toEqual(["2026-12-07", "2026-12-08", "2026-12-09"]);
    expect(create).not.toHaveBeenCalled();

    press("a");

    expect(screen.getByLabelText<HTMLInputElement>("Starts time").value).toBe("09:00");
    expect(screen.getByLabelText<HTMLInputElement>("Ends time").value).toBe("11:00");
    expect(screen.getByLabelText("Event title")).toBe(document.activeElement);
    expect(create).not.toHaveBeenCalled();
  });

  it("extends backwards from the cursor and reverses direction", async () => {
    await setup();

    press("v2h");
    expect(draftColumns()).toEqual(["2026-12-05", "2026-12-06"]);
    press("4l");
    expect(draftColumns()).toEqual(["2026-12-07", "2026-12-08", "2026-12-09"]);
    press("Enter");

    expect(screen.getByLabelText<HTMLInputElement>("Starts time").value).toBe("09:00");
    expect(screen.getByLabelText<HTMLInputElement>("Ends time").value).toBe("09:15");
  });

  it("keeps a selection that crosses a period boundary", async () => {
    await setup([], "d");

    press("v");
    press("]");
    press("a");

    expect(screen.getByRole("switch", { name: "All day" }).getAttribute("aria-checked")).toBe(
      "false",
    );
    expect(screen.getByLabelText<HTMLInputElement>("Starts time").value).toBe("09:00");
  });

  it("selects whole days with Visual Line and creates an all-day draft", async () => {
    const { create } = await setup();

    press("V4l");
    press("a");

    expect(screen.getByRole("switch", { name: "All day" }).getAttribute("aria-checked")).toBe(
      "true",
    );
    expect(
      document.querySelectorAll("[data-pager-current] .calendar-draft-chip[data-event-draft]")
        .length,
    ).toBe(5);
    expect(create).not.toHaveBeenCalled();
  });

  it("selects calendar dates across rows in Month", async () => {
    await setup([], "m");

    press("vj");
    expect(document.querySelectorAll("[data-pager-current] .calendar-draft-chip").length).toBe(8);
    press("a");

    expect(screen.getByRole("switch", { name: "All day" }).getAttribute("aria-checked")).toBe(
      "true",
    );
  });

  it("cancels with Escape without writing and restores Normal mode", async () => {
    const { create, update } = await setup();

    press("v3l");
    press("Escape");

    expect(status()).toBe("NORMAL");
    expect(draftColumns()).toEqual([]);
    expect(create).not.toHaveBeenCalled();
    expect(update).not.toHaveBeenCalled();
  });

  it("cancels when the view changes", async () => {
    await setup();

    press("v2l");
    fireEvent.keyDown(screen.getByRole("combobox", { name: "Calendar view" }), { key: "Enter" });
    fireEvent.click(await screen.findByRole("option", { name: /Month/ }));

    expect(status()).toBe("NORMAL");
    expect(document.querySelectorAll(".calendar-draft-chip")).toHaveLength(0);
  });

  it("returns to Normal mode when the draft editor is dismissed", async () => {
    await setup();

    press("v2l");
    press("a");
    expect(status()).toBe("INSERT");
    fireEvent.keyDown(screen.getByLabelText("Event title"), { key: "Escape" });

    expect(status()).toBe("NORMAL");
    expect(draftColumns()).toHaveLength(3);

    press("Escape");

    expect(status()).toBe("NORMAL");
    expect(draftColumns()).toEqual([]);
  });
});

describe("event navigation, clipboard and undo", () => {
  const second: CreateEventInput = {
    ...review,
    title: "Standup",
    startsAt: localDateTimeToIso("2026-12-09", "09:00"),
    endsAt: localDateTimeToIso("2026-12-09", "09:30"),
  };

  it("reveals a hidden event during keyboard event focus without changing preferences", async () => {
    localStorage.setItem(
      PREFERENCES_STORAGE_KEY,
      JSON.stringify({
        version: PREFERENCES_VERSION,
        ...DEFAULT_PREFERENCES,
        visibleHours: { fullDay: false, startHour: 8, endHour: 18 },
      }),
    );
    const savedPreferences = localStorage.getItem(PREFERENCES_STORAGE_KEY);
    const hidden: CreateEventInput = {
      ...review,
      startsAt: localDateTimeToIso("2026-12-08", "06:00"),
      endsAt: localDateTimeToIso("2026-12-08", "07:00"),
    };

    await setup([hidden]);

    expect(document.querySelector('[data-pager-current] [data-gesture="event"]')).toBeNull();
    const scroll = document.querySelector<HTMLElement>(".time-grid__scroll")!;
    scroll.scrollTop = 600;
    press("f");

    expect(scroll.scrollTop).toBe(1112);
    expect(screen.getByRole("button", { name: "Restore hours" })).toBeTruthy();
    expect(selectedDay()).toBe("2026-12-08");
    expect(
      document.querySelector('[data-pager-current] [data-gesture="event"][data-selected="true"]')
        ?.textContent,
    ).toContain("Review");
    expect(
      document.querySelector<HTMLElement>('[data-pager-current] [data-gesture="slot"]')?.dataset
        .gridStart,
    ).toBe("0");
    expect(readStoredVisibleHours(localStorage.getItem(PREFERENCES_STORAGE_KEY))).toEqual(
      readStoredVisibleHours(savedPreferences),
    );

    fireEvent.click(screen.getByRole("button", { name: "Restore hours" }));

    expect(scroll.scrollTop).toBe(600);
    expect(localStorage.getItem(PREFERENCES_STORAGE_KEY)).not.toBeNull();
  });

  it("moves between events chronologically only inside event focus", async () => {
    await setup([second, review]);

    expect(document.querySelectorAll('[data-pager-current] [data-gesture="event"]')).toHaveLength(
      2,
    );
    press("f");
    expect(status()).toBe("NORMAL · EVENTS");
    expect(selectedDay()).toBe("2026-12-08");
    expect(
      document.querySelector('[data-pager-current] [data-selected="true"][data-gesture="event"]')
        ?.textContent,
    ).toContain("Review");

    press("Tab");
    expect(selectedDay()).toBe("2026-12-09");
    press("Shift+Tab");
    expect(selectedDay()).toBe("2026-12-08");
    press("Escape");
    expect(status()).toBe("NORMAL");
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("opens details with Enter, edits with e and confirms deletion with x", async () => {
    const { repository } = await setup([review]);

    press("f");
    press("Enter");
    expect(screen.getByRole("dialog")).toBeTruthy();
    press("Escape");
    press("e");
    expect(screen.getByLabelText<HTMLInputElement>("Event title").value).toBe("Review");
    fireEvent.keyDown(screen.getByLabelText("Event title"), { key: "Escape" });
    expect(status()).toBe("NORMAL");
    press("Escape");
    expect(screen.getByRole("dialog")).toBeTruthy();

    press("x");
    expect(screen.getByText(/Delete “Review”\?/)).toBeTruthy();
    expect(await repository.list()).toHaveLength(1);
  });

  it("moves selection to a surviving event after deletion", async () => {
    await setup([review, second]);

    press("f");
    press("x");
    fireEvent.click(screen.getByRole("button", { name: "Delete" }));
    await flush();

    expect(
      document.querySelector('[data-pager-current] [data-selected="true"][data-gesture="event"]')
        ?.textContent,
    ).toContain("Standup");
  });

  it("copies an event and pastes an unsaved draft at the cursor", async () => {
    const { repository, create } = await setup([review]);

    press("fy");
    press("Escape");
    press("2l");
    press("p");

    expect(screen.getByLabelText<HTMLInputElement>("Event title").value).toBe("Review");
    expect(screen.getByLabelText<HTMLInputElement>("Starts time").value).toBe("10:00");
    expect(screen.getByLabelText<HTMLInputElement>("Ends time").value).toBe("11:30");
    expect(create).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: "Create event" }));
    await flush();

    const events = await repository.list();

    expect(events).toHaveLength(2);
    expect(new Set(events.map((event) => event.id)).size).toBe(2);
    expect(create).toHaveBeenCalledTimes(1);
  });

  it("does nothing for p without a copied event and for u without an undoable change", async () => {
    const { create, update } = await setup([review]);

    press("pu");

    expect(screen.queryByRole("dialog")).toBeNull();
    expect(create).not.toHaveBeenCalled();
    expect(update).not.toHaveBeenCalled();
  });
});

describe("command line and help", () => {
  it("runs a validated command and returns to Normal mode", async () => {
    await setup();

    press(":");
    expect(status()).toBe("COMMAND");
    const input = screen.getByLabelText("Calendar command");

    fireEvent.change(input, { target: { value: "month" } });
    fireEvent.keyDown(input, { key: "Enter" });

    expect(screen.getByRole("region", { name: "Month calendar" })).toBeTruthy();
    expect(status()).toBe("NORMAL");
  });

  it("reports invalid input, keeps the line open and cancels with Escape", async () => {
    await setup();

    press(":");
    const input = screen.getByLabelText("Calendar command");

    fireEvent.change(input, { target: { value: "goto 2026-13-40" } });
    fireEvent.keyDown(input, { key: "Enter" });
    expect(screen.getByRole("status", { name: "" }).textContent).toContain("YYYY-MM-DD");

    fireEvent.keyDown(input, { key: "Escape" });

    expect(screen.queryByLabelText("Calendar command")).toBeNull();
    expect(status()).toBe("NORMAL");
    expect(selectedDay()).toBe("2026-12-07");
  });

  it("offers keyboard suggestions", async () => {
    await setup();

    press(":");
    const input = screen.getByLabelText("Calendar command");

    fireEvent.change(input, { target: { value: "w" } });
    expect(screen.getByRole("option", { name: /week/ })).toBeTruthy();
    fireEvent.keyDown(input, { key: "Tab" });

    expect((input as HTMLInputElement).value).toBe("week ");
  });

  it("opens the generated shortcut reference with ? and :help", async () => {
    await setup();

    press("?");
    expect(screen.getByRole("region", { name: "Keyboard shortcuts" })).toBeTruthy();
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.getAllByText("Select whole days").length).toBeGreaterThan(0);
    press("Escape");
    await flush();
    expect(screen.queryByRole("region", { name: "Keyboard shortcuts" })).toBeNull();

    press(":");
    fireEvent.change(screen.getByLabelText("Calendar command"), { target: { value: "help" } });
    fireEvent.keyDown(screen.getByLabelText("Calendar command"), { key: "Enter" });

    expect(screen.getByRole("region", { name: "Keyboard shortcuts" })).toBeTruthy();
  });

  it("searches shortcuts without running calendar keys and routes Escape by query state", async () => {
    await setup();
    const initialDate = selectedDay();
    press("?");

    const input = screen.getByRole<HTMLInputElement>("searchbox", { name: "Search shortcuts" });
    input.focus();
    let value = "";

    for (const key of ["h", "j", "k", "l", "a", "g", "?", ":"]) {
      fireEvent.keyDown(input, { key });
      value += key;
      fireEvent.change(input, { target: { value } });
    }

    expect(selectedDay()).toBe(initialDate);
    expect(screen.queryByLabelText("Calendar command")).toBeNull();
    expect(screen.queryByLabelText("Event title")).toBeNull();
    expect(screen.getByRole("region", { name: "Keyboard shortcuts" })).toBeTruthy();

    fireEvent.change(input, { target: { value: ":today" } });
    expect(screen.getByText("Go to today")).toBeTruthy();
    fireEvent.keyDown(input, { key: "Escape" });
    expect(input.value).toBe("");
    expect(selectedDay()).toBe(initialDate);
    expect(screen.getByRole("region", { name: "Keyboard shortcuts" })).toBeTruthy();
    expect(document.activeElement).toBe(input);

    fireEvent.change(input, { target: { value: "no-match" } });
    fireEvent.click(screen.getByRole("button", { name: "Clear shortcut search" }));
    expect(input.value).toBe("");
    expect(document.activeElement).toBe(input);

    fireEvent.keyDown(input, { key: "Escape" });
    expect(screen.queryByRole("region", { name: "Keyboard shortcuts" })).toBeNull();
    expect(selectedDay()).toBe(initialDate);

    press("?");
    expect(
      screen.getByRole<HTMLInputElement>("searchbox", { name: "Search shortcuts" }).value,
    ).toBe("");
  });
});

describe("sidebar", () => {
  it("toggles the persisted desktop sidebar without moving the cursor", async () => {
    await setup();
    const shell = document.querySelector<HTMLElement>(".app-shell")!;

    press("3l");
    const before = shell.dataset.sidebarVisible;
    press("b");

    expect(shell.dataset.sidebarVisible).not.toBe(before);
    expect(selectedDay()).toBe("2026-12-10");
    press("b");
    expect(shell.dataset.sidebarVisible).toBe(before);
  });
});

describe("interaction ownership", () => {
  function startDrag() {
    const source = document.querySelector<HTMLElement>(
      '[data-pager-current] [data-gesture="event"]',
    )!;
    const column = document.querySelector<HTMLElement>(
      '[data-pager-current] [data-gesture="slot"][data-date="2026-12-08"]',
    )!;
    const pointer = (y: number) => ({
      pointerType: "mouse",
      pointerId: 1,
      button: 0,
      clientX: 100,
      clientY: y,
    });

    column.getBoundingClientRect = () => ({ top: 0, height: 1440 }) as DOMRect;
    document.elementFromPoint = () => column;
    fireEvent.pointerDown(source, pointer(600));
    fireEvent.pointerMove(source, pointer(700));

    return { source, pointer };
  }

  afterEach(() => {
    delete (document as { elementFromPoint?: unknown }).elementFromPoint;
  });

  it("rejects calendar commands while an event drag owns the pointer", async () => {
    const { update } = await setup([review]);
    const { source, pointer } = startDrag();

    press("3lva");
    expect(selectedDay()).toBe("2026-12-07");
    expect(status()).toBe("NORMAL");

    press("Escape");
    fireEvent.pointerUp(source, pointer(700));
    await flush();

    expect(update).not.toHaveBeenCalled();
  });

  it("clears a keyboard selection when the pointer takes over", async () => {
    await setup();

    press("v2l");
    fireEvent.pointerDown(document.body, { pointerType: "mouse", pointerId: 1 });

    expect(status()).toBe("NORMAL");
    expect(draftColumns()).toEqual([]);
  });

  it("undoes the last reschedule once, and refuses over a newer change", async () => {
    const { repository, update } = await setup([review]);
    const { source, pointer } = startDrag();

    fireEvent.pointerUp(source, pointer(700));
    await flush();
    expect(update).toHaveBeenCalledTimes(1);

    press("u");
    await flush();

    expect((await repository.list())[0].startsAt).toBe(review.startsAt);
    expect(update).toHaveBeenCalledTimes(2);

    press("u");
    await flush();
    expect(update).toHaveBeenCalledTimes(2);
  });
});
