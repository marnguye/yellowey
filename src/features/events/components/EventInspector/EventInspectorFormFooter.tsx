import type { Ref } from "react";

import { Button } from "../../../../design-system/components";

interface EventInspectorFormFooterProps {
  mode: "create" | "edit";
  saving: boolean;
  canSubmit: boolean;
  confirmDiscard: boolean;
  keepEditingRef: Ref<HTMLDivElement>;
  onCancel: () => void;
  onDiscard: () => void;
  onContinueEditing: () => void;
}

export function EventInspectorFormFooter({
  mode,
  saving,
  canSubmit,
  confirmDiscard,
  keepEditingRef,
  onCancel,
  onDiscard,
  onContinueEditing,
}: EventInspectorFormFooterProps) {
  return (
    <footer className="shrink-0 px-4 py-3">
      {confirmDiscard ? (
        <div className="flex flex-col gap-3">
          <p className="m-0 text-sm font-medium" role="alert">
            Discard unsaved changes?
          </p>

          <div className="flex flex-wrap items-center justify-end gap-2">
            <div ref={keepEditingRef}>
              <Button type="button" variant="neutral" onClick={onContinueEditing}>
                Keep editing
              </Button>
            </div>

            <Button type="button" variant="danger" onClick={onDiscard}>
              Discard
            </Button>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap items-center justify-end gap-2">
          <Button type="button" variant="quiet" title="Esc" disabled={saving} onClick={onCancel}>
            Cancel
          </Button>

          <Button
            type="submit"
            variant="accent"
            title="Cmd/Ctrl + Enter"
            disabled={!canSubmit || saving}
          >
            {saving ? "Saving…" : mode === "create" ? "Create event" : "Save changes"}
          </Button>
        </div>
      )}
    </footer>
  );
}
