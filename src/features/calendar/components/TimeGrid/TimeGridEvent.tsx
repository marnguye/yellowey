import { addDays, getDateKey } from "../../../../shared/calendarDate";
import { timeFormatter } from "../../../../shared/formatters";
import type { CalendarEvent } from "../../../events/event.types";
import { MINUTES_PER_DAY } from "../../utils/timeGridLayout";
import type { layoutDayEvents } from "../../utils/timeGridLayout";

interface TimeGridEventProps {
  item: ReturnType<typeof layoutDayEvents>[number];
  date: Date;
  selected: boolean;
  dragging: boolean;
  onSelect: (event: CalendarEvent, date: Date, edit?: boolean) => void;
}

export function TimeGridEvent({ item, date, selected, dragging, onSelect }: TimeGridEventProps) {
  const { event, startMinute, endMinute, column, columnCount } = item;
  const start = new Date(event.startsAt);
  const end = new Date(event.endsAt);
  const startLabel = start < date ? "Continues" : timeFormatter.format(start);
  const endLabel = end > addDays(date, 1) ? "Continues" : timeFormatter.format(end);
  const width = 100 / columnCount;

  return (
    <button
      type="button"
      className="time-grid__event ds-event pointer-events-auto absolute flex min-w-0 cursor-pointer flex-col gap-0.5 overflow-hidden border border-transparent bg-clip-padding px-1.5 py-1 text-left text-xs leading-tight"
      data-event-id={event.id}
      data-gesture="event"
      data-date={getDateKey(date)}
      data-selected={selected}
      data-draggable="true"
      data-dragging={dragging || undefined}
      aria-pressed={selected}
      aria-label={`${event.title}, ${startLabel} to ${endLabel}`}
      title={event.title}
      style={{
        top: `${(startMinute / MINUTES_PER_DAY) * 100}%`,
        height: `${((endMinute - startMinute) / MINUTES_PER_DAY) * 100}%`,
        left: `${column * width}%`,
        width: `${width}%`,
      }}
      onClick={(click) => {
        click.stopPropagation();
        onSelect(event, date);
      }}
      onDoubleClick={(click) => {
        click.stopPropagation();
        onSelect(event, date, true);
      }}
    >
      <span className="time-grid__event-title shrink-0 overflow-hidden text-ellipsis whitespace-nowrap font-semibold">
        {event.title}
      </span>
      <span className="time-grid__event-time overflow-hidden text-ellipsis whitespace-nowrap tabular-nums text-secondary">
        {startLabel} – {endLabel}
      </span>
    </button>
  );
}
