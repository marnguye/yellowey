import { Button } from "../../../../design-system/components";
import { calendarDateToLocalDate, isSameDay } from "../../../../shared/calendarDate";
import { useTimeFormat } from "../../../../app/preferences/useTimeFormat";
import {
  formatClockMinute,
  formatClockTime,
  fullDateFormatter,
  shortDateFormatter,
} from "../../../../shared/formatters";
import type { TimeFormat } from "../../../../shared/formatters";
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

function describeTimed(start: Date, end: Date, format: TimeFormat): string {
  const first = `${shortDateFormatter.format(start)}, ${formatClockTime(start, format)}`;

  return isSameDay(start, end)
    ? `${fullDateFormatter.format(start)}, ${formatClockTime(start, format)} – ${formatClockTime(end, format)}`
    : `${first} – ${shortDateFormatter.format(end)}, ${formatClockTime(end, format)}`;
}

function describeSelection(selection: CalendarSelection, format: TimeFormat): string {
  if (selection.kind === "all-day") {
    return describeAllDay(
      calendarDateToLocalDate(selection.startDate),
      calendarDateToLocalDate(addCalendarDays(selection.endDateExclusive, -1)),
    );
  }

  const { start, end } = selection;
  const times = `${formatClockMinute(start.minute, format)} – ${formatClockMinute(end.minute, format)}`;

  if (start.date === end.date) {
    return times;
  }

  return `${shortDateFormatter.format(calendarDateToLocalDate(start.date))}, ${formatClockMinute(start.minute, format)} – ${shortDateFormatter.format(calendarDateToLocalDate(end.date))}, ${formatClockMinute(end.minute, format)}`;
}

function describe(
  { preview, selection, invalid }: CalendarManipulationState,
  format: TimeFormat,
): string {
  if (invalid) {
    return "Can’t drop here";
  }

  if (selection) {
    return describeSelection(selection, format);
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

  return describeTimed(new Date(preview.startsAt), new Date(preview.endsAt), format);
}

export function CalendarManipulationFeedback({
  manipulation,
  notice,
  onUndo,
  onDismiss,
}: CalendarManipulationFeedbackProps) {
  const timeFormat = useTimeFormat();

  if (!manipulation && !notice) {
    return null;
  }

  return (
    <div
      className={`ds-popover absolute bottom-3 left-3 z-10 flex max-w-[calc(100%-6rem)] items-center gap-2 px-3 py-1 text-sm ${manipulation ? "pointer-events-none" : ""}`}
      role={manipulation ? undefined : notice?.failed ? "alert" : "status"}
      aria-hidden={manipulation ? true : undefined}
    >
      <span className="min-w-0">
        {manipulation ? describe(manipulation, timeFormat) : notice?.message}
      </span>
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
