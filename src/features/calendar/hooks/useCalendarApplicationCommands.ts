import { useApplicationCommands } from "../../../app/commands/useApplicationCommands";
import type { CommandId } from "../../../app/commands/command.types";
import { useUpdates } from "../../../app/updates/useUpdates";

export function useCalendarApplicationCommands(run: (id: CommandId) => void) {
  const updates = useUpdates();

  useApplicationCommands((id) => {
    if (id === "updates.check") {
      void updates.check();
    } else if (id === "application.quit") {
      void updates.requestQuit();
    } else {
      run(id);
    }
  });
}
