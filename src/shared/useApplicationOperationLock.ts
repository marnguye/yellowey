import { useSyncExternalStore } from "react";

import { applicationOperationLock } from "./applicationOperationLock";

export function useApplicationOperationLock() {
  return useSyncExternalStore(
    (listener) => applicationOperationLock.subscribe(listener),
    () => applicationOperationLock.isLocked(),
    () => applicationOperationLock.isLocked(),
  );
}
