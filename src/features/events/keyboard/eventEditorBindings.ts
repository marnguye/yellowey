import type { KeyBinding } from "../../../app/keyboard/keyboardEngine";

export type EventEditorCommandId =
  | "editor.left"
  | "editor.right"
  | "editor.up"
  | "editor.down"
  | "editor.insert"
  | "editor.append"
  | "editor.activate"
  | "editor.toggleAllDay"
  | "editor.commandLine";

export const EVENT_EDITOR_BINDINGS: readonly KeyBinding<EventEditorCommandId>[] = [
  {
    keys: ["h"],
    modes: ["normal"],
    command: "editor.left",
    group: "Event editor",
    description: "Move left",
    repeatable: true,
    hint: true,
  },
  {
    keys: ["l"],
    modes: ["normal"],
    command: "editor.right",
    group: "Event editor",
    description: "Move right",
    repeatable: true,
    hint: true,
  },
  {
    keys: ["j"],
    modes: ["normal"],
    command: "editor.down",
    group: "Event editor",
    description: "Move down",
    repeatable: true,
    hint: true,
  },
  {
    keys: ["k"],
    modes: ["normal"],
    command: "editor.up",
    group: "Event editor",
    description: "Move up",
    repeatable: true,
    hint: true,
  },
  {
    keys: ["i"],
    modes: ["normal"],
    command: "editor.insert",
    group: "Event editor",
    description: "Edit focused field",
    hint: true,
  },
  {
    keys: ["a"],
    modes: ["normal"],
    command: "editor.append",
    group: "Event editor",
    description: "Edit at end of field",
    hint: true,
  },
  {
    keys: ["Enter"],
    modes: ["normal"],
    command: "editor.activate",
    group: "Event editor",
    description: "Activate focused field",
    hint: true,
  },
  {
    keys: ["g", "a"],
    modes: ["normal"],
    command: "editor.toggleAllDay",
    group: "Event editor",
    description: "Toggle all-day event",
    hint: true,
  },
  {
    keys: [":"],
    modes: ["normal"],
    command: "editor.commandLine",
    group: "Event editor",
    description: "Open command line",
    hint: true,
  },
];
