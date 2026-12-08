import type { CommandId } from "../../../app/commands/command.types";
import type {
  CommandLineDefinition,
  CommandLineEntry,
  CommandLineResult as ParseResult,
} from "../../../app/commands/commandLine/commandLine.types";
import { calendarDateToLocalDate, isCalendarDate } from "../../../shared/calendarDate";
import { CUSTOM_DAY_COUNTS, getViewCommand } from "./calendarViews";

export type CommandLineAction = { type: "command"; id: CommandId } | { type: "goto"; date: Date };

export type CommandLineResult = ParseResult<CommandLineAction>;

export type { CommandLineEntry };

const SIMPLE_COMMANDS: Readonly<Record<string, { id: CommandId; description: string }>> = {
  today: { id: "calendar.today", description: "Go to today" },
  day: { id: getViewCommand("day"), description: "Day view" },
  week: { id: getViewCommand("week"), description: "Week view" },
  month: { id: getViewCommand("month"), description: "Month view" },
  new: { id: "event.create", description: "New event" },
  sidebar: { id: "sidebar.toggle", description: "Toggle the sidebar" },
  help: { id: "help.open", description: "Keyboard shortcuts" },
  settings: { id: "settings.open", description: "Open settings" },
};

const VIEW_USAGE = `view ${CUSTOM_DAY_COUNTS[0]}–${CUSTOM_DAY_COUNTS[CUSTOM_DAY_COUNTS.length - 1]}`;

export const COMMAND_LINE_ENTRIES: readonly CommandLineEntry[] = [
  ...Object.entries(SIMPLE_COMMANDS).map(([name, { description }]) => ({
    name,
    usage: name,
    description,
  })),
  { name: "goto", usage: "goto YYYY-MM-DD", description: "Go to a date" },
  { name: "view", usage: VIEW_USAGE, description: "Custom day view" },
];

function tokenize(input: string): string[] {
  return input.replace(/^\s*:/, "").trim().split(/\s+/).filter(Boolean);
}

export function suggestCommands(input: string): CommandLineEntry[] {
  const [name = ""] = tokenize(input);

  return COMMAND_LINE_ENTRIES.filter((entry) => entry.name.startsWith(name.toLowerCase()));
}

export function parseCommandLine(input: string): CommandLineResult {
  const [name, ...args] = tokenize(input);
  const key = name?.toLowerCase();

  if (!key) {
    return { ok: false, message: "Type a command." };
  }

  const simple = Object.prototype.hasOwnProperty.call(SIMPLE_COMMANDS, key)
    ? SIMPLE_COMMANDS[key]
    : undefined;

  if (simple) {
    return args.length === 0
      ? { ok: true, action: { type: "command", id: simple.id } }
      : { ok: false, message: `:${key} takes no arguments.` };
  }

  if (key === "goto") {
    return args.length === 1 && isCalendarDate(args[0])
      ? { ok: true, action: { type: "goto", date: calendarDateToLocalDate(args[0]) } }
      : { ok: false, message: "Use :goto YYYY-MM-DD with a real date." };
  }

  if (key === "view") {
    const count = Number(args[0]);
    const valid = args.length === 1 && CUSTOM_DAY_COUNTS.some((item) => item === count);

    return valid
      ? {
          ok: true,
          action: {
            type: "command",
            id: getViewCommand(count as (typeof CUSTOM_DAY_COUNTS)[number]),
          },
        }
      : { ok: false, message: "Use :view 2, 3, 4, 5 or 6." };
  }

  return { ok: false, message: `Unknown command: ${key}` };
}

export const CALENDAR_COMMAND_LINE = {
  parse: parseCommandLine,
  suggest: suggestCommands,
} satisfies CommandLineDefinition<CommandLineAction>;
