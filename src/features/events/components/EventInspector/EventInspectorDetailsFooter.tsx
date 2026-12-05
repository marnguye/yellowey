import { useLayoutEffect, useRef } from "react";

import { Pencil } from "lucide-react";

import { Button } from "../../../../design-system/components";

interface EventInspectorDetailsFooterProps {
  title: string;
  confirmDelete: boolean;
  onEdit: () => void;
  onRequestDelete: () => void;
  onCancelDelete: () => void;
  onDelete: () => void;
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
      {confirmDelete ? (
        <div className="flex w-full flex-col gap-3">
          <p className="m-0 break-words text-sm" role="alert">
            Delete “{title}”?
          </p>

          <div className="flex items-center justify-end gap-2">
            <div ref={cancelDeleteRef}>
              <Button type="button" variant="neutral" onClick={onCancelDelete}>
                Cancel
              </Button>
            </div>

            <Button type="button" variant="danger" onClick={onDelete}>
              Delete
            </Button>
          </div>
        </div>
      ) : (
        <>
          <div ref={deleteButtonRef}>
            <Button type="button" variant="danger" onClick={onRequestDelete}>
              Delete event
            </Button>
          </div>

          <Button type="button" variant="neutral" onClick={onEdit}>
            <Pencil aria-hidden="true" />
            Edit event
          </Button>
        </>
      )}
    </footer>
  );
}
