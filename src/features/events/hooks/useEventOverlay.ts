import { useCallback, useRef, useState } from "react";

import type {
  EventAnchor,
  EventAnchorPoint,
  EventDraft,
  EventOverlayState,
  OpenEventOverlayState,
} from "../eventOverlay.types";
import { applicationOperationLock } from "../../../shared/applicationOperationLock";

export function useEventOverlay() {
  const [state, setState] = useState<EventOverlayState>({ mode: "closed" });
  const busyRef = useRef(false);
  const restoreRef = useRef<OpenEventOverlayState | null>(null);
  const editing = state.mode === "create" || state.mode === "edit";

  const open = useCallback((next: OpenEventOverlayState) => {
    if (!busyRef.current && !applicationOperationLock.isLocked()) {
      setState(next);
    }
  }, []);

  const create = useCallback(
    (draft: EventDraft, anchorDate?: string, anchorPoint?: EventAnchorPoint) =>
      open({
        mode: "create",
        draft,
        anchorDate,
        anchorPoint,
      }),
    [open],
  );

  const show = useCallback(
    (eventId: string, anchor: EventAnchor, mode: "details" | "edit" = "details") =>
      open({ mode, eventId, anchor }),
    [open],
  );

  const confirmDelete = useCallback(
    (eventId: string, anchor: EventAnchor) =>
      open({ mode: "details", eventId, anchor, deleteConfirmation: true }),
    [open],
  );

  const close = useCallback(() => setState({ mode: "closed" }), []);

  const closeOnEvent = useCallback((eventId: string, date: string) => {
    restoreRef.current = { mode: "details", eventId, anchor: { source: "calendar", date } };
    setState({ mode: "closed" });
  }, []);

  const dismiss = useCallback(() => {
    if (!busyRef.current) {
      close();
    }
  }, [close]);

  const edit = useCallback(() => {
    setState((current) =>
      current.mode === "details"
        ? { mode: "edit", eventId: current.eventId, anchor: current.anchor }
        : current,
    );
  }, []);

  const requestDelete = useCallback(() => {
    setState((current) =>
      current.mode === "details" ? { ...current, deleteConfirmation: true } : current,
    );
  }, []);

  const cancelDelete = useCallback(() => {
    setState((current) =>
      current.mode === "details" ? { ...current, deleteConfirmation: false } : current,
    );
  }, []);

  const escape = useCallback(() => {
    if (busyRef.current) {
      return;
    }

    setState((current) =>
      current.mode === "details" && current.deleteConfirmation
        ? { ...current, deleteConfirmation: false }
        : { mode: "closed" },
    );
  }, []);

  return {
    state,
    editing,
    busyRef,
    restoreRef,
    create,
    show,
    confirmDelete,
    close,
    closeOnEvent,
    dismiss,
    edit,
    requestDelete,
    cancelDelete,
    escape,
  };
}

export type EventOverlayController = ReturnType<typeof useEventOverlay>;
