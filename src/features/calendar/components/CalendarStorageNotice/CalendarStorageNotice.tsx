import { Button } from "../../../../design-system/components";
import type { useCalendarEvents } from "../../../events/hooks/useCalendarEvents";

interface CalendarStorageNoticeProps {
  loadState: ReturnType<typeof useCalendarEvents>["loadState"];
  onRetry: () => void;
}

export function CalendarStorageNotice({ loadState, onRetry }: CalendarStorageNoticeProps) {
  if (loadState.status === "ready") {
    return null;
  }

  return (
    <div className="ds-popover absolute bottom-4 left-4 right-24 z-10 flex max-w-sm items-center gap-3 p-3 text-sm">
      {loadState.status === "loading" ? (
        <p className="m-0 text-secondary" role="status">
          Loading events…
        </p>
      ) : (
        <>
          <p className="m-0 min-w-0 flex-1" role="alert">
            {loadState.message} Your events were not changed.
          </p>
          <Button type="button" variant="neutral" onClick={onRetry}>
            Try again
          </Button>
        </>
      )}
    </div>
  );
}
