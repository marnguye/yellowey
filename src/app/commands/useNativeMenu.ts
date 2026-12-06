import { useEffect, useRef } from "react";

import { listenToNativeMenu } from "../../platform/tauri/nativeMenu";
import type { CommandId } from "./command.types";

export function useNativeMenu(run: (id: CommandId) => void) {
  const latest = useRef(run);

  useEffect(() => {
    latest.current = run;
  });

  useEffect(() => listenToNativeMenu((id) => latest.current(id)), []);
}
