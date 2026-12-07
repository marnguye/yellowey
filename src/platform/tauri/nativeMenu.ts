import { isTauri } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";

import type { CommandId } from "../../app/commands/command.types";

export const MENU_ACTION_EVENT = "menu-action";

export const MENU_ACTIONS: Readonly<Record<string, CommandId>> = {
  settings: "settings.open",
  "new-event": "event.create",
  "view-day": "calendar.view.day",
  "view-week": "calendar.view.week",
  "view-month": "calendar.view.month",
  today: "calendar.today",
  "toggle-sidebar": "sidebar.toggle",
  shortcuts: "help.open",
  "check-updates": "updates.check",
  quit: "application.quit",
};

export function parseMenuAction(payload: unknown): CommandId | null {
  return typeof payload === "string" && Object.prototype.hasOwnProperty.call(MENU_ACTIONS, payload)
    ? MENU_ACTIONS[payload]
    : null;
}

export function listenToNativeMenu(handler: (id: CommandId) => void): () => void {
  if (!isTauri()) {
    return () => undefined;
  }

  let active = true;
  const unlisten = listen<unknown>(MENU_ACTION_EVENT, ({ payload }) => {
    const command = parseMenuAction(payload);

    if (active && command) {
      handler(command);
    }
  });

  return () => {
    active = false;
    void unlisten.then((stop) => stop()).catch(() => undefined);
  };
}
