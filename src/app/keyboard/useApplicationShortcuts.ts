import { useEffect, useRef } from "react";

import type { CommandId } from "../commands/command.types";
import { isApplePlatform, matchesApplicationShortcut } from "./applicationShortcuts";
import { isApplicationIgnoredTarget } from "./keyboardTargets";

export function useApplicationShortcuts(run: (id: CommandId) => void) {
  const latest = useRef(run);

  useEffect(() => {
    latest.current = run;
  });

  useEffect(() => {
    const apple = isApplePlatform();

    function handleKeyDown(event: KeyboardEvent) {
      if (
        event.defaultPrevented ||
        event.isComposing ||
        event.keyCode === 229 ||
        event.repeat ||
        isApplicationIgnoredTarget(event.target)
      ) {
        return;
      }

      const shortcut = matchesApplicationShortcut(event, apple);

      if (shortcut) {
        event.preventDefault();
        latest.current(shortcut.command);
      }
    }

    window.addEventListener("keydown", handleKeyDown);

    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);
}
