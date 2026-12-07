import { useLayoutEffect, useRef, useState } from "react";
import type { RefObject } from "react";

import { Pencil, Trash2 } from "lucide-react";

import { Button, IconButton } from "../../../../design-system/components";
import { errorMessage } from "../../utils/errorMessage";

interface EventDetailsActionsProps {
  title: string;
  readOnly?: boolean;
  confirmDelete: boolean;
  busyRef: RefObject<boolean>;
  onEdit: () => void;
  onRequestDelete: () => void;
  onCancelDelete: () => void;
  onDelete: () => Promise<void>;
}

export function EventDetailsActions({
  title,
  readOnly = false,
  confirmDelete,
  busyRef,
  onEdit,
  onRequestDelete,
  onCancelDelete,
  onDelete,
}: EventDetailsActionsProps) {
  const cancelDeleteRef = useRef<HTMLDivElement>(null);
  const deleteButtonRef = useRef<HTMLDivElement>(null);
  const wasConfirmingDelete = useRef(false);

  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");

  function handleDelete() {
    if (busyRef.current) {
      return;
    }

    busyRef.current = true;
    setDeleting(true);
    setError("");

    onDelete().then(
      () => {
        busyRef.current = false;
      },
      (error: unknown) => {
        busyRef.current = false;
        setDeleting(false);
        setError(errorMessage(error, "Unable to delete event."));
      },
    );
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

  if (readOnly) {
    return null;
  }

  return (
    <footer className="flex shrink-0 flex-wrap items-center justify-between gap-2 px-3 pb-3 pt-2">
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
              <Button variant="neutral" disabled={deleting} onClick={onCancelDelete}>
                Cancel
              </Button>
            </div>

            <Button variant="danger" disabled={deleting} onClick={handleDelete}>
              {deleting ? "Deleting…" : "Delete"}
            </Button>
          </div>
        </div>
      ) : (
        <>
          <div ref={deleteButtonRef}>
            <IconButton
              icon={Trash2}
              size="compact"
              aria-label="Delete event"
              title="Delete event"
              className="hover:text-danger"
              disabled={deleting || readOnly}
              onClick={onRequestDelete}
            />
          </div>

          <Button
            variant="neutral"
            size="compact"
            aria-label="Edit event"
            title="Edit event"
            disabled={deleting || readOnly}
            onClick={onEdit}
          >
            <Pencil className="size-icon-sm" aria-hidden="true" />
            Edit
          </Button>
        </>
      )}
    </footer>
  );
}
