import { cleanup, fireEvent, renderHook } from "@testing-library/react";

import { afterEach, describe, expect, it, vi } from "vitest";

import type { CommandRegistry } from "../commands/command.types";
import { useKeyboard } from "./useKeyboard";

afterEach(() => {
  cleanup();
});

describe("useKeyboard", () => {
  function setup(enabled = true) {
    const nextDay = vi.fn();
    const startOfMonth = vi.fn();
    const escape = vi.fn();

    const commands: CommandRegistry = {
      "calendar.nextDay": {
        label: "Next day",
        execute: nextDay,
      },
      "calendar.startOfMonth": {
        label: "Start of month",
        execute: startOfMonth,
      },
      "event.escape": {
        label: "Escape inspector",
        execute: escape,
      },
    };

    const hook = renderHook(() => useKeyboard({ commands, enabled }));

    return {
      nextDay,
      startOfMonth,
      escape,
      ...hook,
    };
  }

  it("executes a single-key command", () => {
    const { nextDay } = setup();

    fireEvent.keyDown(window, { key: "l" });

    expect(nextDay).toHaveBeenCalledTimes(1);
  });

  it("executes a multi-key sequence", () => {
    const { startOfMonth } = setup();

    fireEvent.keyDown(window, { key: "g" });

    expect(startOfMonth).not.toHaveBeenCalled();

    fireEvent.keyDown(window, { key: "g" });

    expect(startOfMonth).toHaveBeenCalledTimes(1);
  });

  it("ignores modified keys", () => {
    const { nextDay } = setup();

    fireEvent.keyDown(window, {
      key: "l",
      metaKey: true,
    });

    expect(nextDay).not.toHaveBeenCalled();
  });

  it("ignores commands when disabled", () => {
    const { nextDay } = setup(false);

    fireEvent.keyDown(window, { key: "l" });

    expect(nextDay).not.toHaveBeenCalled();
  });

  it("keeps Escape available when Vim shortcuts are disabled", () => {
    const { escape } = setup(false);

    fireEvent.keyDown(window, { key: "Escape" });

    expect(escape).toHaveBeenCalledTimes(1);
  });

  it("ignores composing and repeated character key presses", () => {
    const { nextDay } = setup();

    fireEvent.keyDown(window, { key: "l", isComposing: true });
    fireEvent.keyDown(window, { key: "l", repeat: true });

    expect(nextDay).not.toHaveBeenCalled();
  });

  it("ignores typing inside inputs", () => {
    const { nextDay } = setup();

    const input = document.createElement("input");

    document.body.appendChild(input);

    try {
      fireEvent.keyDown(input, { key: "l" });

      expect(nextDay).not.toHaveBeenCalled();
    } finally {
      input.remove();
    }
  });

  it("cancels a sequence with Escape", () => {
    const { startOfMonth } = setup();

    fireEvent.keyDown(window, { key: "g" });
    fireEvent.keyDown(window, { key: "Escape" });
    fireEvent.keyDown(window, { key: "g" });

    expect(startOfMonth).not.toHaveBeenCalled();
  });

  it("removes listeners on unmount", () => {
    const { nextDay, unmount } = setup();

    unmount();

    fireEvent.keyDown(window, { key: "l" });

    expect(nextDay).not.toHaveBeenCalled();
  });
});
