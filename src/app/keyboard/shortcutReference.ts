import {
  APPLICATION_SHORTCUTS,
  formatApplicationShortcut,
  isApplePlatform,
} from "./applicationShortcuts";
import { KEY_BINDINGS, getBindingLabel } from "./keybindings";
import type { CalendarKeyBinding } from "./keybindings";
import { MAX_COUNT } from "./keyboardEngine";
import type { KeyboardMode } from "./keyboardEngine";

export const MODE_LABELS: Readonly<Record<KeyboardMode, string>> = {
  normal: "NORMAL",
  visual: "VISUAL",
  visualLine: "VISUAL LINE",
  insert: "INSERT",
  command: "COMMAND",
};

export const COUNT_NOTE = `Type a number before a motion to repeat it, for example 3l or 4j. Counts go up to ${MAX_COUNT} and apply only to motions.`;

export function getModeHints(
  mode: KeyboardMode,
  bindings: readonly CalendarKeyBinding[] = KEY_BINDINGS,
): string {
  return bindings
    .filter((binding) => binding.hint && binding.modes.includes(mode))
    .map((binding) => (binding.keys[0] === "Escape" ? "Esc" : getBindingLabel(binding)))
    .join(" ");
}

export interface ShortcutReferenceRow {
  keys: string;
  description: string;
  modes: readonly KeyboardMode[];
}

export interface ShortcutReferenceGroup {
  name: string;
  rows: ShortcutReferenceRow[];
}

export interface StatusBarHint {
  keys: string;
  description: string;
}

export function getStatusBarHints(mode: KeyboardMode): readonly StatusBarHint[] {
  switch (mode) {
    case "normal":
      return [
        { keys: "h j k l", description: "Move" },
        { keys: "a", description: "New" },
        { keys: ":", description: "Command" },
        { keys: "?", description: "Help" },
      ];

    case "visual":
    case "visualLine":
      return [
        { keys: "h j k l", description: "Extend" },
        { keys: "a", description: "Create" },
        { keys: "Esc", description: "Cancel" },
      ];

    case "insert":
    case "command":
      return [];
  }
}

export const APPLICATION_GROUP = "Application";

export function getShortcutGroups(
  bindings: readonly CalendarKeyBinding[] = KEY_BINDINGS,
  apple: boolean = isApplePlatform(),
): ShortcutReferenceGroup[] {
  const groups = new Map<string, ShortcutReferenceRow[]>();

  for (const binding of bindings) {
    const rows = groups.get(binding.group) ?? [];

    rows.push({
      keys: binding.keys[0] === "Escape" ? "Esc" : getBindingLabel(binding),
      description: binding.description,
      modes: binding.modes,
    });

    groups.set(binding.group, rows);
  }

  groups.set(
    APPLICATION_GROUP,
    APPLICATION_SHORTCUTS.map((shortcut) => ({
      keys: formatApplicationShortcut(shortcut, apple),
      description: shortcut.description,
      modes: ["normal", "visual", "visualLine"],
    })),
  );

  return Array.from(groups, ([name, rows]) => ({
    name,
    rows,
  }));
}
