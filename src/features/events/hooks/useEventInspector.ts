import { useCallback, useState } from "react";

import type { EventInspectorState } from "../eventInspector.types";
import { createEventDraft } from "../utils/eventForm";

export function useEventInspector() {
  const [state, setState] = useState<EventInspectorState>({ mode: "closed" });
  const editing = state.mode === "create" || state.mode === "edit";

  const create = useCallback((date: Date, startMinute?: number) => {
    setState((current) =>
      current.mode === "create" || current.mode === "edit"
        ? current
        : { mode: "create", draft: createEventDraft(date, startMinute) },
    );
  }, []);

  const show = useCallback((eventId: string, mode: "details" | "edit" = "details") => {
    setState({ mode, eventId });
  }, []);

  const confirmDelete = useCallback((eventId: string) => {
    setState({ mode: "details", eventId, deleteConfirmation: true });
  }, []);

  const close = useCallback(() => setState({ mode: "closed" }), []);

  const closeEvent = useCallback((eventId: string) => {
    setState((current) =>
      "eventId" in current && current.eventId === eventId ? { mode: "closed" } : current,
    );
  }, []);

  const edit = useCallback(() => {
    setState((current) =>
      current.mode === "details" ? { mode: "edit", eventId: current.eventId } : current,
    );
  }, []);

  const cancelEdit = useCallback(() => {
    setState((current) =>
      current.mode === "edit" ? { mode: "details", eventId: current.eventId } : current,
    );
  }, []);

  const requestDelete = useCallback(() => {
    setState((current) =>
      current.mode === "details" ? { ...current, deleteConfirmation: true } : current,
    );
  }, []);

  const cancelDelete = useCallback(() => {
    setState((current) =>
      current.mode === "details" ? { mode: "details", eventId: current.eventId } : current,
    );
  }, []);

  const escape = useCallback(() => {
    setState((current) => {
      if (current.mode !== "details") {
        return current;
      }

      return current.deleteConfirmation
        ? { mode: "details", eventId: current.eventId }
        : { mode: "closed" };
    });
  }, []);

  return {
    state,
    editing,
    create,
    show,
    close,
    closeEvent,
    edit,
    cancelEdit,
    requestDelete,
    confirmDelete,
    cancelDelete,
    escape,
  };
}
