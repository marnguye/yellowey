import { Button } from "../../../../design-system/components";

interface EventEditorFooterProps {
  mode: "create" | "edit";
  saving: boolean;
  canSubmit: boolean;
  onCancel: () => void;
}

export function EventEditorFooter({ mode, saving, canSubmit, onCancel }: EventEditorFooterProps) {
  return (
    <footer className="flex shrink-0 flex-wrap items-center justify-end gap-2 p-3">
      <Button
        data-editor-field="cancel"
        type="button"
        variant="quiet"
        title="Esc"
        disabled={saving}
        onClick={onCancel}
      >
        Cancel
      </Button>

      <Button
        data-editor-field="save"
        type="submit"
        variant="accent"
        title="Cmd/Ctrl + Enter"
        disabled={!canSubmit || saving}
      >
        {saving ? "Saving…" : mode === "create" ? "Create event" : "Save changes"}
      </Button>
    </footer>
  );
}
