import { CALENDAR_VIEWS, getViewCommand } from "../../features/calendar/utils/calendarViews";
import type { CommandId } from "../commands/command.types";

export interface Keybinding {
  keys: readonly string[];
  command: CommandId;
}

export const VIM_KEYBINDINGS: readonly Keybinding[] = [
  { keys: ["h"], command: "calendar.previousDay" },
  { keys: ["l"], command: "calendar.nextDay" },

  { keys: ["j"], command: "calendar.nextWeek" },
  { keys: ["k"], command: "calendar.previousWeek" },

  { keys: ["H"], command: "calendar.previousMonth" },
  { keys: ["L"], command: "calendar.nextMonth" },

  { keys: ["["], command: "calendar.previousPeriod" },
  { keys: ["]"], command: "calendar.nextPeriod" },

  { keys: ["t"], command: "calendar.today" },

  { keys: ["g", "g"], command: "calendar.startOfMonth" },
  { keys: ["G"], command: "calendar.endOfMonth" },

  ...CALENDAR_VIEWS.map(({ value, shortcut }) => ({
    keys: [shortcut],
    command: getViewCommand(value),
  })),

  { keys: ["a"], command: "event.create" },
  { keys: ["e"], command: "event.edit" },
  { keys: ["x"], command: "event.delete" },
];
