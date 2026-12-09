import type { CommandId } from "../commands/command.types";

export interface SearchableCommand {
  id: CommandId;
  aliases: readonly string[];
}

export const SEARCHABLE_COMMANDS: readonly SearchableCommand[] = [
  {
    id: "event.create",
    aliases: ["new", "add", "appointment", "create event"],
  },
  {
    id: "calendar.today",
    aliases: ["today", ":today", "now", "current date"],
  },
  {
    id: "calendar.view.day",
    aliases: ["day view", "daily"],
  },
  {
    id: "calendar.view.week",
    aliases: ["week view", "weekly"],
  },
  {
    id: "calendar.view.month",
    aliases: ["month view", "monthly"],
  },
  {
    id: "calendar.nextPeriod",
    aliases: ["next", "forward", "next period"],
  },
  {
    id: "calendar.previousPeriod",
    aliases: ["previous", "back", "previous period"],
  },
  {
    id: "sidebar.toggle",
    aliases: ["sidebar", "panel", "toggle sidebar"],
  },
  {
    id: "settings.open",
    aliases: ["settings", "preferences", "configuration"],
  },
  {
    id: "help.open",
    aliases: ["help", "keyboard shortcuts", "keybindings"],
  },
  {
    id: "updates.check",
    aliases: ["update", "version", "check for updates"],
  },
];
