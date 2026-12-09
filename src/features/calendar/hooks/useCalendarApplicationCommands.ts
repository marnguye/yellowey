import { useApplicationCommands } from "../../../app/commands/useApplicationCommands";
import type { CommandId, CommandRegistry } from "../../../app/commands/command.types";
import { useUpdates } from "../../../app/updates/useUpdates";
import { useApplicationOperationLock } from "../../../shared/useApplicationOperationLock";

export function useCalendarApplicationCommands(run: (id: CommandId) => void) {
  const updates = useUpdates();
  const installationLocked = useApplicationOperationLock();

  const commands: CommandRegistry = {
    "updates.check": {
      label: "Check for updates",
      enabled: !installationLocked,
      execute: () => void updates.check(),
    },
  };

  const dispatch = useApplicationCommands((id) => {
    if (id === "updates.check") {
      void updates.check();
    } else if (id === "application.quit") {
      void updates.requestQuit();
    } else {
      run(id);
    }
  });

  return { commands, dispatch };
}
