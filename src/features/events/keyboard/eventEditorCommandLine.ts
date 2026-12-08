import type {
  CommandLineDefinition,
  CommandLineEntry,
  CommandLineResult,
} from "../../../app/commands/commandLine/commandLine.types";

export type EventEditorExCommand = "w" | "q" | "wq" | "q!";

export const EVENT_EDITOR_EX_COMMANDS = [
  {
    command: "w",
    description: "Save event",
  },
  {
    command: "q",
    description: "Close editor",
  },
  {
    command: "wq",
    description: "Save and close",
  },
  {
    command: "q!",
    description: "Discard changes and close",
  },
] as const satisfies readonly {
  command: EventEditorExCommand;
  description: string;
}[];

export const EVENT_EDITOR_COMMAND_LINE_ENTRIES: readonly CommandLineEntry[] =
  EVENT_EDITOR_EX_COMMANDS.map(({ command, description }) => ({
    name: command,
    usage: command,
    description,
  }));

function normalize(input: string): string {
  return input.trim().replace(/^:/, "").trim();
}

export function parseEventEditorCommand(input: string): EventEditorExCommand | null {
  const value = normalize(input);

  return EVENT_EDITOR_EX_COMMANDS.find(({ command }) => command === value)?.command ?? null;
}

export function parseEventEditorCommandLine(
  input: string,
): CommandLineResult<EventEditorExCommand> {
  const value = normalize(input);

  if (!value) {
    return { ok: false, message: "Type a command." };
  }

  const command = parseEventEditorCommand(input);

  return command
    ? { ok: true, action: command }
    : { ok: false, message: `Unknown command: ${value}` };
}

export function suggestEventEditorCommands(input: string): readonly CommandLineEntry[] {
  const value = normalize(input);

  return EVENT_EDITOR_COMMAND_LINE_ENTRIES.filter(({ name }) => name.startsWith(value));
}

export const EVENT_EDITOR_COMMAND_LINE = {
  parse: parseEventEditorCommandLine,
  suggest: suggestEventEditorCommands,
} satisfies CommandLineDefinition<EventEditorExCommand>;
