import { useCallback, useRef, useState } from "react";
import { useEventEditorSequence } from "../keyboard/useEventEditorSequence";

import type {
  EventAnchor,
  EventAnchorPoint,
  EventDraft,
  EventEditorMode,
  EventOverlayState,
  OpenEventOverlayState,
} from "../eventOverlay.types";
import { applicationOperationLock } from "../../../shared/applicationOperationLock";

export function useEventOverlay() {
  const [state, setState] = useState<EventOverlayState>({ mode: "closed" });
  const [editorMode, setEditorMode] = useState<EventEditorMode>("insert");
  const editorSequence = useEventEditorSequence();
  const { reset: resetEditorSequence } = editorSequence;
  const busyRef = useRef(false);
  const restoreRef = useRef<OpenEventOverlayState | null>(null);
  const editing = state.mode === "create" || state.mode === "edit";

  const changeEditorMode = useCallback(
    (mode: EventEditorMode) => {
      resetEditorSequence();
      setEditorMode(mode);
    },
    [resetEditorSequence],
  );

  const open = useCallback(
    (next: OpenEventOverlayState) => {
      if (busyRef.current || applicationOperationLock.isLocked()) {
        return;
      }

      changeEditorMode("insert");
      setState(next);
    },
    [changeEditorMode],
  );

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

  const close = useCallback(() => {
    resetEditorSequence();
    setState({ mode: "closed" });
  }, [resetEditorSequence]);

  const closeOnEvent = useCallback(
    (eventId: string, date: string) => {
      resetEditorSequence();

      restoreRef.current = {
        mode: "details",
        eventId,
        anchor: {
          source: "calendar",
          date,
        },
      };

      setState({ mode: "closed" });
    },
    [resetEditorSequence],
  );

  const dismiss = useCallback(() => {
    if (!busyRef.current) {
      close();
    }
  }, [close]);

  const edit = useCallback(() => {
    if (busyRef.current || applicationOperationLock.isLocked()) {
      return;
    }

    changeEditorMode("insert");

    setState((current) =>
      current.mode === "details"
        ? {
            mode: "edit",
            eventId: current.eventId,
            anchor: current.anchor,
          }
        : current,
    );
  }, [changeEditorMode]);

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
    resetEditorSequence();

    setState((current) => {
      if (current.mode === "details" && current.deleteConfirmation) {
        return {
          ...current,
          deleteConfirmation: false,
        };
      }

      if (current.mode === "edit") {
        return {
          mode: "details",
          eventId: current.eventId,
          anchor: current.anchor,
        };
      }

      return { mode: "closed" };
    });
  }, [resetEditorSequence]);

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
    editorKeyboard: {
      mode: editorMode,
      setMode: changeEditorMode,
      sequence: editorSequence,
    },
  };
}

export type EventOverlayController = ReturnType<typeof useEventOverlay>;
