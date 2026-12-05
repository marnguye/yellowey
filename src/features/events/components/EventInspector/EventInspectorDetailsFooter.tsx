import { useLayoutEffect, useRef, useState } from "react";

import { Pencil } from "lucide-react";

import { Button } from "../../../../design-system/components";
import { errorMessage } from "../../utils/errorMessage";

interface EventInspectorDetailsFooterProps {
  title: string;
  confirmDelete: boolean;
  onEdit: () => void;
  onRequestDelete: () => void;
  onCancelDelete: () => void;
  onDelete: () => Promise<void>;
}

export function EventInspectorDetailsFooter({
  title,
  confirmDelete,
  onEdit,
  onRequestDelete,
  onCancelDelete,
  onDelete,
}: EventInspectorDetailsFooterProps) {
  const cancelDeleteRef = useRef<HTMLDivElement>(null);
  const deleteButtonRef = useRef<HTMLDivElement>(null);
  const wasConfirmingDelete = useRef(false);
  const deletingRef = useRef(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");

  function handleDelete() {
    if (deletingRef.current) {
      return;
    }

    deletingRef.current = true;
    setDeleting(true);
    setError("");

    onDelete().catch((error: unknown) => {
      deletingRef.current = false;
      setDeleting(false);
      setError(errorMessage(error, "Unable to delete event."));
    });
  }

  useLayoutEffect(() => {
    if (confirmDelete) {
      cancelDeleteRef.current?.querySelector("button")?.focus({ preventScroll: true });

      wasConfirmingDelete.current = true;
    } else if (wasConfirmingDelete.current) {
      deleteButtonRef.current?.querySelector("button")?.focus({ preventScroll: true });

      wasConfirmingDelete.current = false;
    }
  }, [confirmDelete]);

  return (
    <footer className="flex shrink-0 flex-wrap items-center justify-end gap-2 px-4 py-3">
      {error && (
        <p className="m-0 w-full text-sm text-danger" role="alert">
          {error}
        </p>
      )}
      {confirmDelete ? (
        <div className="flex w-full flex-col gap-3">
          <p className="m-0 break-words text-sm" role="alert">
            Delete “{title}”?
          </p>

          <div className="flex items-center justify-end gap-2">
            <div ref={cancelDeleteRef}>
              <Button type="button" variant="neutral" disabled={deleting} onClick={onCancelDelete}>
                Cancel
              </Button>
            </div>

            <Button type="button" variant="danger" disabled={deleting} onClick={handleDelete}>
              {deleting ? "Deleting…" : "Delete"}
            </Button>
          </div>
        </div>
      ) : (
        <>
          <div ref={deleteButtonRef}>
            <Button type="button" variant="danger" disabled={deleting} onClick={onRequestDelete}>
              Delete event
            </Button>
          </div>

          <Button type="button" variant="neutral" disabled={deleting} onClick={onEdit}>
            <Pencil aria-hidden="true" />
            Edit event
          </Button>
        </>
      )}
    </footer>
  );
}
