import { describe, expect, it } from "vitest";

import { KEY_BINDINGS } from "./keybindings";
import {
  INITIAL_KEY_STATE,
  MAX_COUNT,
  SEQUENCE_TIMEOUT_MS,
  getKeyToken,
  resolveKey,
} from "./keyboardEngine";
import type { KeyEngineState, KeyboardMode } from "./keyboardEngine";

function press(
  keys: readonly string[],
  mode: KeyboardMode = "normal",
  options: { repeat?: boolean; gap?: number } = {},
) {
  let state: KeyEngineState = INITIAL_KEY_STATE;
  let now = 0;
  let last = resolveKey(KEY_BINDINGS, state, { token: "", mode, repeat: false, now });

  for (const token of keys) {
    now += options.gap ?? 10;
    last = resolveKey(KEY_BINDINGS, state, { token, mode, repeat: options.repeat ?? false, now });
    state = last.state;
  }

  return { ...last, state };
}

const command = (keys: readonly string[], mode?: KeyboardMode) => {
  const { outcome } = press(keys, mode);

  return outcome.type === "run" ? { command: outcome.binding.command, count: outcome.count } : null;
};

describe("keyboard engine", () => {
  it("runs single and multi-key bindings", () => {
    expect(command(["l"])).toEqual({ command: "calendar.nextDay", count: undefined });
    expect(command(["g", "g"])?.command).toBe("calendar.startOfMonth");
    expect(command(["g", "3"])?.command).toBe("calendar.view.3days");
  });

  it("keeps a partial sequence pending and consumes the key", () => {
    const { outcome, state } = press(["g"]);

    expect(outcome.type).toBe("consume");
    expect(state.keys).toEqual(["g"]);
  });

  it("resets on an invalid sequence and ignores unbound keys", () => {
    const invalid = press(["g", "x"]);

    expect(invalid.outcome.type).toBe("consume");
    expect(invalid.state).toEqual(INITIAL_KEY_STATE);
    expect(press(["z"]).outcome.type).toBe("ignore");
  });

  it("parses counts and passes them to count-aware commands", () => {
    expect(command(["3", "l"])).toEqual({ command: "calendar.nextDay", count: 3 });
    expect(command(["1", "2", "j"])?.count).toBe(12);
    expect(command(["1", "0", "l"])?.count).toBe(10);
  });

  it("treats a standalone 0 as a binding and 0 inside a count as a digit", () => {
    expect(command(["0"])?.command).toBe("calendar.firstSlot");
    expect(command(["2", "0", "l"])?.count).toBe(20);
  });

  it("bounds counts", () => {
    expect(command(["9", "9", "9", "9", "9", "l"])?.count).toBe(MAX_COUNT);
  });

  it("rejects counts on commands that are not count-aware without running them", () => {
    for (const keys of [
      ["3", "a"],
      ["2", "g", "g"],
      ["4", "x"],
      ["3", "u"],
    ]) {
      const { outcome, state } = press(keys);

      expect(outcome.type).toBe("consume");
      expect(state).toEqual(INITIAL_KEY_STATE);
    }
  });

  it("resets a count and a sequence after the timeout", () => {
    const state = press(["3"]).state;
    const result = resolveKey(KEY_BINDINGS, state, {
      token: "l",
      mode: "normal",
      repeat: false,
      now: state.at + SEQUENCE_TIMEOUT_MS + 1,
    });

    expect(result.outcome).toMatchObject({ type: "run", count: undefined });
  });

  it("cancels pending input with Escape without running anything", () => {
    for (const keys of [
      ["g", "Escape"],
      ["3", "Escape"],
    ]) {
      const { outcome, state } = press(keys);

      expect(outcome.type).toBe("consume");
      expect(state).toEqual(INITIAL_KEY_STATE);
    }

    expect(command(["Escape"])?.command).toBe("event.escape");
  });

  it("repeats only explicitly repeatable single keys", () => {
    expect(press(["l"], "normal", { repeat: true }).outcome.type).toBe("run");
    expect(press(["a"], "normal", { repeat: true }).outcome.type).toBe("consume");
    expect(press(["x"], "normal", { repeat: true }).outcome.type).toBe("consume");
  });

  it("uses mode-specific bindings", () => {
    expect(command(["a"], "normal")?.command).toBe("event.create");
    expect(command(["a"], "visual")?.command).toBe("selection.create");
    expect(command(["Enter"], "visualLine")?.command).toBe("selection.create");
    expect(command(["e"], "visual")).toBeNull();
    expect(command(["l"], "insert")).toBeNull();
    expect(command(["l"], "command")).toBeNull();
  });

  it("never binds the same sequence twice in one mode", () => {
    const seen = new Set<string>();

    for (const binding of KEY_BINDINGS) {
      for (const mode of binding.modes) {
        const id = `${mode}:${binding.keys.join("\u0000")}`;

        expect(seen.has(id), id).toBe(false);
        seen.add(id);
      }
    }
  });

  it("never lets one sequence be the strict prefix of another in a mode", () => {
    for (const mode of ["normal", "visual", "visualLine"] as const) {
      const keys = KEY_BINDINGS.filter((binding) => binding.modes.includes(mode)).map(
        (binding) => binding.keys,
      );

      for (const first of keys) {
        for (const second of keys) {
          const prefix =
            first.length < second.length && first.every((key, index) => key === second[index]);

          expect(prefix, `${first.join("")} / ${second.join("")}`).toBe(false);
        }
      }
    }
  });

  it("only allows counts on motions", () => {
    const counted = KEY_BINDINGS.filter((binding) => binding.countable).map(
      (binding) => binding.command,
    );

    expect(counted.sort()).toEqual(
      [
        "calendar.nextDay",
        "calendar.previousDay",
        "calendar.nextSlot",
        "calendar.previousSlot",
        "calendar.nextMonth",
        "calendar.previousMonth",
        "calendar.nextPeriod",
        "calendar.previousPeriod",
      ].sort(),
    );
  });

  it("tokenizes keys", () => {
    expect(getKeyToken({ key: "l", shiftKey: false })).toBe("l");
    expect(getKeyToken({ key: "Tab", shiftKey: true })).toBe("Shift+Tab");
    expect(getKeyToken({ key: "Shift", shiftKey: true })).toBeNull();
    expect(getKeyToken({ key: "ArrowDown", shiftKey: false })).toBeNull();
  });
});
