import type { MouseEvent } from "react";

import { getDateKey, isSameDay, isWeekend } from "../../../../shared/calendarDate";
import { formatMinute, fullDateFormatter } from "../../../../shared/formatters";
import type { CalendarEvent } from "../../../events/event.types";
import { MINUTES_PER_DAY } from "../../utils/timeGridLayout";
import type { layoutDayEvents } from "../../utils/timeGridLayout";
import { TimeGridEvent } from "./TimeGridEvent";

interface TimeGridDayColumnProps {
  date: Date;
  now: Date;
  selected: boolean;
  items: ReturnType<typeof layoutDayEvents>;
  draftMinute: number | null;
  selectedEventId: string | null;
  onCreateEvent: (date: Date, startMinute: number) => void;
  onSelectEvent: (event: CalendarEvent, date: Date, edit?: boolean) => void;
}

const percent = (minutes: number) => `${(minutes / MINUTES_PER_DAY) * 100}%`;

export function TimeGridDayColumn({
  date,
  now,
  selected,
  items,
  draftMinute,
  selectedEventId,
  onCreateEvent,
  onSelectEvent,
}: TimeGridDayColumnProps) {
  function handleDoubleClick(event: MouseEvent<HTMLDivElement>) {
    const bounds = event.currentTarget.getBoundingClientRect();
    const quarter = Math.floor(((event.clientY - bounds.top) / bounds.height) * 96) || 0;

    onCreateEvent(date, Math.max(0, Math.min(95, quarter)) * 15);
  }

  return (
    <div
      className="time-grid__day data-[weekend=true]:bg-surface-muted"
      data-weekend={isWeekend(date)}
      data-selected={selected}
      data-gesture="slot"
      data-date={getDateKey(date)}
      onDoubleClick={handleDoubleClick}
    >
      {Array.from({ length: 24 }, (_, hour) => (
        <div key={hour} className="time-grid__slot" aria-hidden="true" />
      ))}

      {draftMinute !== null && (
        <button
          type="button"
          className="absolute inset-x-0.5 z-[2] cursor-pointer overflow-hidden rounded-sm border border-transparent bg-accent px-1 text-left text-xs font-semibold text-accent-foreground"
          style={{ top: percent(draftMinute), height: percent(60) }}
          aria-label={`New event on ${fullDateFormatter.format(date)} at ${formatMinute(draftMinute)}`}
          onClick={() => onCreateEvent(date, draftMinute)}
        >
          + {formatMinute(draftMinute)}
        </button>
      )}

      <div className="time-grid__events">
        {items.map((item) => (
          <TimeGridEvent
            key={item.event.id}
            item={item}
            date={date}
            selected={item.event.id === selectedEventId}
            onSelect={onSelectEvent}
          />
        ))}
      </div>

      {isSameDay(date, now) && (
        <div
          className="time-grid__now pointer-events-none absolute left-0 right-0 z-[3] h-px bg-time-grid-now"
          aria-hidden="true"
          style={{ top: percent(now.getHours() * 60 + now.getMinutes()) }}
        />
      )}
    </div>
  );
}
