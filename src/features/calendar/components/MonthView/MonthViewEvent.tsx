import { getDateKey } from "../../../../shared/calendarDate";
import { timeFormatter } from "../../../../shared/formatters";
import type { CalendarEvent } from "../../../events/event.types";
import { getEventStart } from "../../../events/utils/eventRange";

interface MonthViewEventProps {
  event: CalendarEvent;
  date: Date;
  selected: boolean;
  onSelect: (event: CalendarEvent, date: Date, edit?: boolean) => void;
}

export function MonthViewEvent({ event, date, selected, onSelect }: MonthViewEventProps) {
  const key = getDateKey(date);
  const startKey = getDateKey(getEventStart(event));
  const continues = startKey < key;
  const time = event.allDay ? null : timeFormatter.format(new Date(event.startsAt));

  return (
    <button
      type="button"
      className="month-view__event flex min-w-0 cursor-pointer items-center gap-[5px] overflow-hidden rounded-sm border-0 bg-event-yellow px-[5px] py-[3px] text-left text-xs leading-tight text-event-yellow-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus data-[selected=true]:ring-2 data-[selected=true]:ring-focus"
      data-event-id={event.id}
      data-gesture="event"
      data-date={key}
      data-selected={selected}
      aria-pressed={selected}
      title={event.title}
      aria-label={`${continues ? "Continues, " : ""}${time ?? "All day"} ${event.title}`}
      onClick={(click) => {
        click.stopPropagation();
        onSelect(event, date);
      }}
      onDoubleClick={(click) => {
        click.stopPropagation();
        onSelect(event, date, true);
      }}
    >
      {continues && (
        <span className="month-view__meta shrink-0" aria-hidden="true">
          ↳
        </span>
      )}
      {time && startKey === key && (
        <span className="month-view__meta shrink-0 tabular-nums">{time}</span>
      )}
      <span className="month-view__title min-w-0 overflow-hidden text-ellipsis whitespace-nowrap font-medium">
        {event.title}
      </span>
    </button>
  );
}
