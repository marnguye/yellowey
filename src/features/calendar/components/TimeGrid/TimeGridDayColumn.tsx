import type { MouseEvent } from "react";

import { getDateKey, isSameDay, isWeekend } from "../../../../shared/calendarDate";
import { formatMinute, fullDateFormatter } from "../../../../shared/formatters";
import type { CalendarEvent } from "../../../events/event.types";
import { getSelectionSegment } from "../../utils/calendarSelection";
import type { CalendarSelection, TimedCalendarSelection } from "../../utils/calendarSelection";
import { getGridPercent, getSlotMinute } from "../../utils/timeGridGeometry";
import type { PositionedEvent } from "../../utils/timeGridLayout";
import type { TimeGridInteraction } from "./timeGrid.types";
import { TimeGridDraft } from "./TimeGridDraft";
import { TimeGridDragPreview } from "./TimeGridDragPreview";
import { TimeGridEvent } from "./TimeGridEvent";
import { TimeGridResizeHandles } from "./TimeGridResizeHandles";

interface TimeGridDayColumnProps extends TimeGridInteraction {
  date: Date;
  now: Date;
  selected: boolean;
  items: PositionedEvent[];
  slot: TimedCalendarSelection | null;
  selection: CalendarSelection | null;
  selectedEventId: string | null;
  onCreateEvent: (date: Date, startMinute: number) => void;
  onSelectEvent: (event: CalendarEvent, date: Date, edit?: boolean) => void;
}

export function TimeGridDayColumn({
  date,
  now,
  selected,
  items,
  slot,
  selection,
  selectedEventId,
  onCreateEvent,
  onSelectEvent,
  dragPreview,
  draggingEventId,
  resizeEventId,
}: TimeGridDayColumnProps) {
  const dateKey = getDateKey(date);
  const slotSegment = slot ? getSelectionSegment(slot, dateKey) : null;

  function handleDoubleClick(event: MouseEvent<HTMLDivElement>) {
    onCreateEvent(date, getSlotMinute(event.currentTarget, event.clientY));
  }

  return (
    <div
      className="time-grid__day data-[weekend=true]:bg-surface-muted"
      data-weekend={isWeekend(date)}
      data-selected={selected}
      data-gesture="slot"
      data-date={dateKey}
      onDoubleClick={handleDoubleClick}
    >
      {Array.from({ length: 24 }, (_, hour) => (
        <div key={hour} className="time-grid__slot" aria-hidden="true" />
      ))}

      {slotSegment && (
        <button
          type="button"
          className="absolute inset-x-0.5 z-[2] cursor-pointer overflow-hidden rounded-sm border border-transparent bg-accent px-1 text-left text-xs font-semibold text-accent-foreground"
          style={{
            top: getGridPercent(slotSegment.minute),
            height: getGridPercent(slotSegment.endMinute - slotSegment.minute),
          }}
          aria-label={`New event on ${fullDateFormatter.format(date)} at ${formatMinute(slotSegment.minute)}`}
          onClick={() => onCreateEvent(date, slotSegment.minute)}
        >
          + {formatMinute(slotSegment.minute)}
        </button>
      )}

      <div className="time-grid__events">
        {items.map((item) => (
          <TimeGridEvent
            key={item.event.id}
            item={item}
            date={date}
            selected={item.event.id === selectedEventId}
            dragging={item.event.id === draggingEventId}
            onSelect={onSelectEvent}
          />
        ))}
        {items.map((item) => (
          <TimeGridResizeHandles
            key={item.event.id}
            item={item}
            date={date}
            active={item.event.id === resizeEventId}
          />
        ))}
      </div>

      <TimeGridDraft date={dateKey} selection={selection} />

      {dragPreview && <TimeGridDragPreview event={dragPreview} date={date} />}

      {isSameDay(date, now) && (
        <div
          className="time-grid__now pointer-events-none absolute left-0 right-0 z-[3] h-px bg-time-grid-now"
          aria-hidden="true"
          style={{ top: getGridPercent(now.getHours() * 60 + now.getMinutes()) }}
        />
      )}
    </div>
  );
}
