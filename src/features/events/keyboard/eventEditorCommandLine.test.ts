import { describe, expect, it } from "vitest";

import {
  EVENT_EDITOR_COMMAND_LINE_ENTRIES,
  EVENT_EDITOR_EX_COMMANDS,
  parseEventEditorCommand,
  parseEventEditorCommandLine,
  suggestEventEditorCommands,
} from "./eventEditorCommandLine";

describe("parseEventEditorCommand", () => {
  it.each([
    ["w", "w"],
    ["q", "q"],
    ["wq", "wq"],
    ["q!", "q!"],
    [":w", "w"],
    [":q", "q"],
    [":wq", "wq"],
    [":q!", "q!"],
    ["  w  ", "w"],
    [" :wq ", "wq"],
  ])("parses %j as %j", (input, expected) => {
    expect(parseEventEditorCommand(input)).toBe(expected);
  });

  it.each([
    "",
    ":",
    " ",
    "unknown",
    "W",
    "Q",
    "w!",
    "wq!",
    "qw",
    "write",
    "quit",
    "w extra",
    "::w",
    "q!!",
    "w\nq",
  ])("rejects unsupported command %j", (input) => {
    expect(parseEventEditorCommand(input)).toBeNull();
  });

  it("defines unique commands", () => {
    const commands = EVENT_EDITOR_EX_COMMANDS.map(({ command }) => command);

    expect(new Set(commands).size).toBe(commands.length);
  });

  it("returns the editor command suggestions for each prefix", () => {
    expect(suggestEventEditorCommands("").map(({ name }) => name)).toEqual(["w", "q", "wq", "q!"]);
    expect(suggestEventEditorCommands("w").map(({ name }) => name)).toEqual(["w", "wq"]);
    expect(suggestEventEditorCommands("q").map(({ name }) => name)).toEqual(["q", "q!"]);
    expect(suggestEventEditorCommands("q!").map(({ name }) => name)).toEqual(["q!"]);
    expect(suggestEventEditorCommands("today")).toEqual([]);
    expect(parseEventEditorCommandLine("").ok).toBe(false);
    expect(EVENT_EDITOR_COMMAND_LINE_ENTRIES).toHaveLength(4);
  });
});
