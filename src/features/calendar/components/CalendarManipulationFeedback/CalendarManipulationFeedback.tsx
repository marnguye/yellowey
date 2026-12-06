import { Button } from "../../../../design-system/components";
import { calendarDateToLocalDate, isSameDay } from "../../../../shared/calendarDate";
import {
  formatMinute,
  fullDateFormatter,
  shortDateFormatter,
  timeFormatter,
} from "../../../../shared/formatters";
import { addCalendarDays } from "../../../events/utils/eventDate";
import type { CalendarManipulationState } from "../../hooks/useCalendarManipulation";
import type { RescheduleNotice } from "../../hooks/useEventReschedule";
import type { CalendarSelection } from "../../utils/calendarSelection";

interface CalendarManipulationFeedbackProps {
  manipulation: CalendarManipulationState | null;
  notice: RescheduleNotice | null;
  onUndo: () => void;
  onDismiss: () => void;
}

function describeAllDay(first: Date, last: Date): string {
  const range =
    first < last ? shortDateFormatter.formatRange(first, last) : shortDateFormatter.format(first);

  return `${range} · All day`;
}

function describeTimed(start: Date, end: Date): string {
  const first = `${shortDateFormatter.format(start)}, ${timeFormatter.format(start)}`;

  return isSameDay(start, end)
    ? `${fullDateFormatter.format(start)}, ${timeFormatter.format(start)} – ${timeFormatter.format(end)}`
    : `${first} – ${shortDateFormatter.format(end)}, ${timeFormatter.format(end)}`;
}

function describeSelection(selection: CalendarSelection): string {
  if (selection.kind === "all-day") {
    return describeAllDay(
      calendarDateToLocalDate(selection.startDate),
      calendarDateToLocalDate(addCalendarDays(selection.endDateExclusive, -1)),
    );
  }

  const { start, end } = selection;
  const times = `${formatMinute(start.minute)} – ${formatMinute(end.minute)}`;

  if (start.date === end.date) {
    return times;
  }

  return `${shortDateFormatter.format(calendarDateToLocalDate(start.date))}, ${formatMinute(start.minute)} – ${shortDateFormatter.format(calendarDateToLocalDate(end.date))}, ${formatMinute(end.minute)}`;
}

function describe({ preview, selection, invalid }: CalendarManipulationState): string {
  if (invalid) {
    return "Can’t drop here";
  }

  if (selection) {
    return describeSelection(selection);
  }

  if (!preview) {
    return "";
  }

  if (preview.allDay) {
    return describeAllDay(
      calendarDateToLocalDate(preview.startsAt),
      calendarDateToLocalDate(addCalendarDays(preview.endsAt, -1)),
    );
  }

  return describeTimed(new Date(preview.startsAt), new Date(preview.endsAt));
}

export function CalendarManipulationFeedback({
  manipulation,
  notice,
  onUndo,
  onDismiss,
}: CalendarManipulationFeedbackProps) {
  if (!manipulation && !notice) {
    return null;
  }

  return (
    <div
      className={`ds-popover absolute bottom-3 left-3 z-10 flex max-w-[calc(100%-6rem)] items-center gap-2 px-3 py-1 text-sm ${manipulation ? "pointer-events-none" : ""}`}
      role={manipulation ? undefined : notice?.failed ? "alert" : "status"}
      aria-hidden={manipulation ? true : undefined}
    >
      <span className="min-w-0">{manipulation ? describe(manipulation) : notice?.message}</span>
      {!manipulation && notice?.undo && (
        <Button size="compact" variant="neutral" onClick={onUndo}>
          Undo
        </Button>
      )}
      {!manipulation && (
        <Button size="compact" variant="quiet" onClick={onDismiss}>
          Dismiss
        </Button>
      )}
    </div>
  );
}
