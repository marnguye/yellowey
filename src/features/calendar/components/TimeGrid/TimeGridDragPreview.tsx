import { addDays } from "../../../../shared/calendarDate";
import { timeFormatter } from "../../../../shared/formatters";
import type { CalendarEvent } from "../../../events/event.types";
import { getGridPercent } from "../../utils/timeGridGeometry";
import { layoutDayEvents } from "../../utils/timeGridLayout";

interface TimeGridDragPreviewProps {
  event: CalendarEvent;
  date: Date;
}

function getLabel(event: CalendarEvent, date: Date): string {
  const start = new Date(event.startsAt);
  const end = new Date(event.endsAt);
  const first = start >= date;
  const last = end <= addDays(date, 1);

  if (first && last) {
    return `${timeFormatter.format(start)} – ${timeFormatter.format(end)}`;
  }

  if (first) {
    return `${timeFormatter.format(start)} –`;
  }

  return last ? `– ${timeFormatter.format(end)}` : "";
}

export function TimeGridDragPreview({ event, date }: TimeGridDragPreviewProps) {
  const item = layoutDayEvents(date, [event])[0];

  if (!item) {
    return null;
  }

  const { startMinute, endMinute } = item;

  return (
    <div
      className="time-grid__drag-preview"
      aria-hidden="true"
      style={{
        top: getGridPercent(startMinute),
        height: getGridPercent(endMinute - startMinute),
      }}
    >
      <span className="time-grid__event-title truncate font-semibold">{event.title}</span>

      <span className="truncate tabular-nums">{getLabel(event, date)}</span>
    </div>
  );
}
