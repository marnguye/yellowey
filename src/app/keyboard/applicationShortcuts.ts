import type { CommandId } from "../commands/command.types";

export interface ApplicationShortcut {
  command: CommandId;
  key: string;
  description: string;
}

export const SETTINGS_SHORTCUT: ApplicationShortcut = {
  command: "settings.open",
  key: ",",
  description: "Open settings",
};

export const APPLICATION_SHORTCUTS: readonly ApplicationShortcut[] = [SETTINGS_SHORTCUT];

export function isApplePlatform(): boolean {
  return /mac|iphone|ipad|ipod/i.test(navigator.platform || navigator.userAgent);
}

export function matchesApplicationShortcut(
  event: Pick<KeyboardEvent, "key" | "metaKey" | "ctrlKey" | "altKey" | "shiftKey">,
  apple: boolean,
): ApplicationShortcut | null {
  const primary = apple ? event.metaKey && !event.ctrlKey : event.ctrlKey && !event.metaKey;

  if (!primary || event.altKey || event.shiftKey) {
    return null;
  }

  return APPLICATION_SHORTCUTS.find((shortcut) => shortcut.key === event.key) ?? null;
}

export function formatApplicationShortcut(shortcut: ApplicationShortcut, apple: boolean): string {
  return apple ? `⌘${shortcut.key}` : `Ctrl+${shortcut.key}`;
}
