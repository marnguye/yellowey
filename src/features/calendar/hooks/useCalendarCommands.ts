import { useMemo } from "react";

import type { CommandId, CommandRegistry } from "../../../app/commands/command.types";
import { useKeyboard } from "../../../app/keyboard/useKeyboard";
import type { useEventInspector } from "../../events/hooks/useEventInspector";

export function useCalendarCommands(
  navigation: CommandRegistry,
  inspector: ReturnType<typeof useEventInspector>,
  selectedDate: Date,
  vimEnabled: boolean,
) {
  const { state, editing, create, edit, requestDelete, escape } = inspector;

  const commands = useMemo<CommandRegistry>(
    () => ({
      ...navigation,
      "event.create": {
        label: "New event",
        enabled: !editing,
        execute: () => create(selectedDate),
      },
      "event.edit": {
        label: "Edit selected event",
        enabled: state.mode === "details",
        execute: edit,
      },
      "event.delete": {
        label: "Request deletion of selected event",
        enabled: state.mode === "details",
        execute: requestDelete,
      },
      "event.escape": {
        label: "Close inspector or dismiss confirmation",
        enabled: state.mode !== "closed",
        execute: escape,
      },
    }),
    [navigation, selectedDate, state.mode, editing, create, edit, requestDelete, escape],
  );

  useKeyboard({ commands, enabled: vimEnabled });

  return function executeCommand(id: CommandId) {
    const command = commands[id];

    if (command && command.enabled !== false) {
      command.execute();
    }
  };
}
