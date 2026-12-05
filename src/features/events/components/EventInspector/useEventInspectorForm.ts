import { useLayoutEffect, useRef, useState } from "react";

import type { FormEvent, KeyboardEvent } from "react";

import type { CreateEventInput } from "../../event.types";

import {
  formToEvent,
  isEventFormDirty,
  moveFormStart,
  type EventFormValues,
} from "../../utils/eventForm";

interface UseEventInspectorFormOptions {
  mode: "create" | "edit";
  initialValues: EventFormValues;
  onSubmit: (input: CreateEventInput) => void;
  onCancel: () => void;
}

export function useEventInspectorForm({
  mode,
  initialValues,
  onSubmit,
  onCancel,
}: UseEventInspectorFormOptions) {
  const formRef = useRef<HTMLFormElement>(null);
  const titleRef = useRef<HTMLInputElement>(null);
  const keepEditingRef = useRef<HTMLDivElement>(null);
  const submittedRef = useRef(false);

  const [values, setValues] = useState<EventFormValues>(initialValues);

  const [error, setError] = useState("");
  const [confirmDiscard, setConfirmDiscard] = useState(false);

  const isDirty = isEventFormDirty(values, initialValues);

  useLayoutEffect(() => {
    titleRef.current?.focus({ preventScroll: true });

    if (mode === "edit") {
      titleRef.current?.select();
    }
  }, [mode]);

  useLayoutEffect(() => {
    if (confirmDiscard) {
      keepEditingRef.current?.querySelector("button")?.focus({ preventScroll: true });
    }
  }, [confirmDiscard]);

  function updateField<K extends keyof EventFormValues>(field: K, value: EventFormValues[K]) {
    setValues((current) => ({
      ...current,
      [field]: value,
    }));

    setError("");
  }

  function updateStart(date: string, startTime: string) {
    setValues((current) => moveFormStart(current, date, startTime));

    setError("");
  }

  function continueEditing() {
    setConfirmDiscard(false);

    requestAnimationFrame(() => titleRef.current?.focus({ preventScroll: true }));
  }

  function requestClose() {
    if (isDirty) {
      setConfirmDiscard(true);
    } else {
      onCancel();
    }
  }

  function handleKeyDown(event: KeyboardEvent<HTMLFormElement>) {
    if (event.defaultPrevented || event.nativeEvent.isComposing) {
      return;
    }

    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();

      if (confirmDiscard) {
        continueEditing();
      } else {
        requestClose();
      }

      return;
    }

    if (event.key === "Enter" && (event.metaKey || event.ctrlKey) && !confirmDiscard) {
      event.preventDefault();
      event.stopPropagation();

      formRef.current?.requestSubmit();
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (confirmDiscard || submittedRef.current) {
      return;
    }

    try {
      const input = formToEvent(values);

      submittedRef.current = true;
      onSubmit(input);
    } catch (error) {
      submittedRef.current = false;

      setError(error instanceof Error ? error.message : "Unable to save event.");
    }
  }

  return {
    formRef,
    titleRef,
    keepEditingRef,
    values,
    error,
    confirmDiscard,
    updateField,
    updateStart,
    continueEditing,
    requestClose,
    handleKeyDown,
    handleSubmit,
  };
}
