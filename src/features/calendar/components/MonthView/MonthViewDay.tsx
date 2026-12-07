import type { KeyboardEvent } from "react";

import {
  getDateKey,
  getToday,
  isSameDay,
  isSameMonth,
  isWeekend,
} from "../../../../shared/calendarDate";
import { useWeekStart } from "../../../../app/preferences/useWeekStart";
import { formatFullCalendarDate } from "../../../../shared/formatters";
import { useDateFormat } from "../../../../app/preferences/useDateFormat";
import type { CalendarEvent } from "../../../events/event.types";
import type { CalendarSelection } from "../../utils/calendarSelection";
import { CalendarDraftChip } from "../CalendarDraft/CalendarDraftChip";
import { useCalendarDraft } from "../CalendarDraft/calendarDraftContext";
import { MonthViewEvent } from "./MonthViewEvent";

interface MonthViewDayProps {
  date: Date;
  selectedDate: Date;
  events: readonly CalendarEvent[];
  selectedEventId: string | null;
  selection: CalendarSelection | null;
  cursorEnabled: boolean;
  onSelectDate: (date: Date) => void;
  onCreateEvent: (date: Date) => void;
  onSelectEvent: (event: CalendarEvent, date: Date, edit?: boolean) => void;
  onShowMore: () => void;
  onKeyDown: (event: KeyboardEvent<HTMLButtonElement>, date: Date) => void;
}

const MAX_VISIBLE_EVENTS = 3;

export function MonthViewDay({
  date,
  selectedDate,
  events,
  selectedEventId,
  selection,
  cursorEnabled,
  onSelectDate,
  onCreateEvent,
  onSelectEvent,
  onShowMore,
  onKeyDown,
}: MonthViewDayProps) {
  const weekStart = useWeekStart();
  const dateFormat = useDateFormat();
  const selected = isSameDay(date, selectedDate);
  const today = isSameDay(date, getToday());
  const outside = !isSameMonth(date, selectedDate);
  const remaining = events.length - MAX_VISIBLE_EVENTS;
  const active = useCalendarDraft(selection);
  const key = getDateKey(date);

  return (
    <div
      className="month-view__day relative flex min-h-0 min-w-0 flex-col items-stretch gap-1 overflow-hidden border-b border-border bg-background p-1.5 text-primary data-[weekend=true]:bg-surface-muted data-[outside=true]:text-tertiary"
      data-selected={selected}
      data-cursor={selected && cursorEnabled}
      data-today={today}
      data-outside={outside}
      data-weekend={isWeekend(date)}
      data-gesture="day"
      data-date={key}
      onDoubleClick={() => onCreateEvent(date)}
    >
      <button
        type="button"
        className="month-view__date-button group flex min-h-6 shrink-0 cursor-pointer items-center border-0 bg-transparent p-0 text-left text-primary focus-visible:z-10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
        aria-label={`${formatFullCalendarDate(date, dateFormat)}, ${events.length} events`}
        aria-pressed={selected}
        aria-current={today ? "date" : undefined}
        data-focus-fallback
        data-today={today}
        data-outside={outside}
        data-gesture-pass
        tabIndex={selected ? 0 : -1}
        onClick={() => onSelectDate(date)}
        onDoubleClick={(click) => {
          click.stopPropagation();
          onCreateEvent(date);
        }}
        onKeyDown={(key) => onKeyDown(key, date)}
      >
        <span className="inline-flex size-[26px] items-center justify-center rounded-control text-sm tabular-nums group-data-[outside=true]:text-tertiary group-data-[today=true]:bg-accent-subtle group-data-[today=true]:font-semibold group-aria-pressed:!bg-accent group-aria-pressed:font-semibold group-aria-pressed:text-accent-foreground">
          {date.getDate()}
        </span>
      </button>

      {active?.kind === "all-day" && (
        <CalendarDraftChip
          selection={active}
          date={key}
          editing={!selection}
          rowStart={date.getDay() === weekStart}
        />
      )}

      <div className="flex min-w-0 flex-col gap-[3px] overflow-hidden">
        {events.slice(0, MAX_VISIBLE_EVENTS).map((event) => (
          <MonthViewEvent
            key={event.id}
            event={event}
            date={date}
            selected={event.id === selectedEventId}
            onSelect={onSelectEvent}
          />
        ))}

        {remaining > 0 && (
          <button
            type="button"
            className="min-h-5 cursor-pointer self-start border-0 bg-transparent px-1 text-left text-xs text-secondary hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
            aria-label={`${remaining} more events on ${formatFullCalendarDate(date, dateFormat)}`}
            onDoubleClick={(click) => click.stopPropagation()}
            onClick={() => {
              onSelectDate(date);
              onShowMore();
            }}
          >
            +{remaining} more
          </button>
        )}
      </div>
    </div>
  );
}
