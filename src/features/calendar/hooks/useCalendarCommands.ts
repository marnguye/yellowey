import { useMemo } from "react";

import type { CommandId, CommandRegistry } from "../../../app/commands/command.types";
import { useKeyboard } from "../../../app/keyboard/useKeyboard";
import { createEventDraft } from "../../events/utils/eventForm";
import type { EventOverlayController } from "../../events/hooks/useEventOverlay";

export function useCalendarCommands(
  navigation: CommandRegistry,
  overlay: EventOverlayController,
  selectedDate: Date,
  vimEnabled: boolean,
) {
  const { state, editing, create, edit, requestDelete, escape } = overlay;

  const commands = useMemo<CommandRegistry>(
    () => ({
      ...navigation,
      "event.create": {
        label: "New event",
        enabled: !editing,
        execute: () => create(createEventDraft(selectedDate)),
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
        label: "Close event or dismiss confirmation",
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
