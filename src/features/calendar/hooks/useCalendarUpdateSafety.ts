import { useLayoutEffect } from "react";

import { canInstallUpdate } from "../../../app/updates/updateInstallGuard";
import { useUpdates } from "../../../app/updates/useUpdates";
import { applicationOperationLock } from "../../../shared/applicationOperationLock";
import type { useCalendarEvents } from "../../events/hooks/useCalendarEvents";
import type { useEventOverlay } from "../../events/hooks/useEventOverlay";
import type { useEventReschedule } from "./useEventReschedule";

interface CalendarUpdateSafetyProps {
  overlay: ReturnType<typeof useEventOverlay>;
  store: ReturnType<typeof useCalendarEvents>;
  reschedule: ReturnType<typeof useEventReschedule>;
  manipulating: boolean;
}

export function useCalendarUpdateSafety({
  overlay,
  store,
  reschedule,
  manipulating,
}: CalendarUpdateSafetyProps) {
  const { registerInstallSafety } = useUpdates();

  useLayoutEffect(
    () =>
      registerInstallSafety(() => {
        if (
          !canInstallUpdate({
            editing: overlay.editing || overlay.state.mode !== "closed",
            saving: overlay.busyRef.current,
            manipulating,
            databaseBusy: store.isBusy(),
            rescheduling: Boolean(reschedule.pending),
          })
        ) {
          return null;
        }
        return applicationOperationLock.tryAcquire();
      }),
    [registerInstallSafety, overlay, store, reschedule.pending, manipulating],
  );
}
