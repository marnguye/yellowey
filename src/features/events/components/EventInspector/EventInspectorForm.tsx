import type { CreateEventInput } from "../../event.types";
import type { EventFormValues } from "../../utils/eventForm";

import { EventInspectorHeader } from "./EventInspectorHeader";
import { EventInspectorFormFields } from "./EventInspectorFormFields";
import { EventInspectorFormFooter } from "./EventInspectorFormFooter";

import { useEventInspectorForm } from "./useEventInspectorForm";

interface EventInspectorFormProps {
  mode: "create" | "edit";
  initialValues: EventFormValues;
  onSubmit: (input: CreateEventInput) => Promise<void>;
  onCancel: () => void;
}

export function EventInspectorForm({
  mode,
  initialValues,
  onSubmit,
  onCancel,
}: EventInspectorFormProps) {
  const {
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
  } = useEventInspectorForm({
    mode,
    initialValues,
    onSubmit,
    onCancel,
  });

  return (
    <form
      ref={formRef}
      className="flex min-h-0 min-w-0 flex-1 flex-col"
      data-keyboard-ignore
      onSubmit={handleSubmit}
      onKeyDown={handleKeyDown}
    >
      <EventInspectorHeader
        title={mode === "create" ? "New event" : "Edit event"}
        closeLabel="Close event editor"
        onClose={requestClose}
      />

      <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-y-auto overscroll-contain px-4 py-3">
        <EventInspectorFormFields
          values={values}
          titleRef={titleRef}
          error={error}
          disabled={confirmDiscard || saving}
          onChange={updateField}
          onStartChange={updateStart}
        />
      </div>

      <EventInspectorFormFooter
        mode={mode}
        saving={saving}
        canSubmit={Boolean(values.title.trim())}
        confirmDiscard={confirmDiscard}
        keepEditingRef={keepEditingRef}
        onCancel={requestClose}
        onDiscard={onCancel}
        onContinueEditing={continueEditing}
      />
    </form>
  );
}
