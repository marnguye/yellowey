import { useContext, useLayoutEffect, useRef } from "react";
import type { FormEvent, KeyboardEvent } from "react";

import { eventEditorLabel } from "./eventOverlayLabels";
import { EventEditorContext } from "./eventEditorContext";
import { EventEditorFields } from "./EventEditorFields";
import { EventEditorFooter } from "./EventEditorFooter";

export function EventEditor({ onCancel }: { onCancel: () => void }) {
  const editor = useContext(EventEditorContext);
  const titleRef = useRef<HTMLInputElement>(null);
  const mode = editor?.mode;
  const error = editor?.error;

  useLayoutEffect(() => {
    titleRef.current?.focus({ preventScroll: true });

    if (mode === "edit") {
      titleRef.current?.select();
    }
  }, [mode]);

  useLayoutEffect(() => {
    if (error) {
      titleRef.current?.focus({ preventScroll: true });
    }
  }, [error]);

  if (!editor?.values) {
    return null;
  }

  const { values, saving, submit } = editor;

  function handleKeyDown(event: KeyboardEvent<HTMLFormElement>) {
    if (
      event.key === "Enter" &&
      (event.metaKey || event.ctrlKey) &&
      !event.nativeEvent.isComposing
    ) {
      event.preventDefault();
      submit();
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    submit();
  }

  return (
    <form
      className="flex min-h-0 min-w-0 flex-col"
      aria-label={eventEditorLabel(editor.mode)}
      data-keyboard-ignore
      onSubmit={handleSubmit}
      onKeyDown={handleKeyDown}
    >
      <div className="min-h-0 overflow-y-auto overscroll-contain px-3 pt-3">
        <EventEditorFields
          values={values}
          titleRef={titleRef}
          error={editor.error}
          disabled={saving}
          calendars={editor.calendars}
          calendarDisabled={editor.mode === "edit"}
          onChange={editor.updateField}
          onStartChange={editor.updateStart}
        />
      </div>

      <EventEditorFooter
        mode={editor.mode}
        saving={saving}
        canSubmit={Boolean(values.title.trim())}
        onCancel={onCancel}
      />
    </form>
  );
}
