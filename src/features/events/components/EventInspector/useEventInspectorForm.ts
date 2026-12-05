import { useLayoutEffect, useRef, useState } from "react";

import type { FormEvent, KeyboardEvent } from "react";

import type { CreateEventInput } from "../../event.types";

import {
  formToEvent,
  isEventFormDirty,
  moveFormStart,
  type EventFormValues,
} from "../../utils/eventForm";
import { errorMessage } from "../../utils/errorMessage";

interface UseEventInspectorFormOptions {
  mode: "create" | "edit";
  initialValues: EventFormValues;
  onSubmit: (input: CreateEventInput) => Promise<void>;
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
  const [saving, setSaving] = useState(false);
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
    if (submittedRef.current) {
      return;
    }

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

    let input: CreateEventInput;

    try {
      input = formToEvent(values);
    } catch (error) {
      setError(errorMessage(error, "Unable to save event."));
      return;
    }

    submittedRef.current = true;
    setSaving(true);
    setError("");

    onSubmit(input).catch((error: unknown) => {
      submittedRef.current = false;
      setSaving(false);
      setError(errorMessage(error, "Unable to save event."));
      requestAnimationFrame(() => titleRef.current?.focus({ preventScroll: true }));
    });
  }

  return {
    formRef,
    titleRef,
    keepEditingRef,
    values,
    error,
    saving,
    confirmDiscard,
    updateField,
    updateStart,
    continueEditing,
    requestClose,
    handleKeyDown,
    handleSubmit,
  };
}
