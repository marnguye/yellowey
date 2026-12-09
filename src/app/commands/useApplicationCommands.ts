import { useCallback, useState } from "react";

import { useApplicationShortcuts } from "../keyboard/useApplicationShortcuts";
import type { CommandId } from "./command.types";
import { createCommandDeduper } from "./commandDeduper";
import { useNativeMenu } from "./useNativeMenu";

export function useApplicationCommands(run: (id: CommandId) => void) {
  const [accept] = useState(createCommandDeduper);

  const runOnce = useCallback(
    (id: CommandId) => {
      if (accept(id)) {
        run(id);
      }
    },
    [accept, run],
  );

  useApplicationShortcuts(runOnce);
  useNativeMenu(runOnce);

  return runOnce;
}
