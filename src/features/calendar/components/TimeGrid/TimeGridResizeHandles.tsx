import { addDays, getDateKey } from "../../../../shared/calendarDate";
import { getGridPercent } from "../../utils/timeGridGeometry";
import type { PositionedEvent } from "../../utils/timeGridLayout";

interface TimeGridResizeHandlesProps {
  item: PositionedEvent;
  date: Date;
  active: boolean;
}

export function TimeGridResizeHandles({ item, date, active }: TimeGridResizeHandlesProps) {
  const { event, startMinute, endMinute, column, columnCount } = item;
  const edges = [
    { edge: "start", minute: startMinute, shown: new Date(event.startsAt) >= date },
    { edge: "end", minute: endMinute, shown: new Date(event.endsAt) <= addDays(date, 1) },
  ] as const;

  return edges
    .filter(({ shown }) => shown)
    .map(({ edge, minute }) => (
      <div
        key={edge}
        className="time-grid__resize"
        aria-hidden="true"
        data-gesture="resize"
        data-edge={edge}
        data-event-id={event.id}
        data-date={getDateKey(date)}
        data-active={active || undefined}
        style={{
          top: getGridPercent(minute),
          left: `${(column * 100) / columnCount}%`,
          width: `${100 / columnCount}%`,
        }}
      />
    ));
}
