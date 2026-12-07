import { getDateKey } from "../../../../shared/calendarDate";
import { useTimeFormat } from "../../../../app/preferences/useTimeFormat";
import { formatClockTime } from "../../../../shared/formatters";
import type { CalendarEvent } from "../../../events/event.types";
import { getEventStart } from "../../../events/utils/eventRange";
import { useCalendarColorStyle } from "../../../calendars/calendarColorContext";

interface MonthViewEventProps {
  event: CalendarEvent;
  date: Date;
  selected: boolean;
  onSelect: (event: CalendarEvent, date: Date, edit?: boolean) => void;
}

export function MonthViewEvent({ event, date, selected, onSelect }: MonthViewEventProps) {
  const timeFormat = useTimeFormat();
  const key = getDateKey(date);
  const startKey = getDateKey(getEventStart(event));
  const calendarColorStyle = useCalendarColorStyle(event.calendarId);

  const continues = startKey < key;
  const time = event.allDay ? null : formatClockTime(new Date(event.startsAt), timeFormat);

  return (
    <button
      type="button"
      className="month-view__event ds-event flex min-w-0 cursor-pointer items-center gap-[5px] overflow-hidden border-0 px-[5px] py-[3px] text-left text-xs leading-tight"
      data-event-id={event.id}
      data-gesture="event"
      data-date={key}
      data-draggable="true"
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
      style={calendarColorStyle}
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
