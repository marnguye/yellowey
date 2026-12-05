import type { CalendarEvent } from "../../../events/event.types";
import {
  addCalendarDays,
  calendarDateToLocalDate,
  formatDateInput,
} from "../../../events/utils/eventDate";
import { compareEvents, eventOccursOnDate, getEventStart } from "../../../events/utils/eventRange";

interface TimelineProps {
  selectedDate: Date;
  events: readonly CalendarEvent[];
  selectedEventId: string | null;
  onSelectEvent: (event: CalendarEvent, date: Date, edit?: boolean) => void;
}

const dayFormatter = new Intl.DateTimeFormat("en", {
  weekday: "long",
  month: "short",
  day: "numeric",
});

const dateFormatter = new Intl.DateTimeFormat("en", {
  month: "short",
  day: "numeric",
});

const timeFormatter = new Intl.DateTimeFormat("en-GB", {
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

function timelineDate(event: CalendarEvent): string {
  return event.allDay ? event.startsAt : formatDateInput(getEventStart(event));
}

function formatEventRange(event: CalendarEvent): string {
  if (event.allDay) {
    const lastDate = addCalendarDays(event.endsAt, -1);
    const start = calendarDateToLocalDate(event.startsAt);
    const end = calendarDateToLocalDate(lastDate);

    return formatDateInput(start) === lastDate
      ? "All day"
      : `All day · ${dateFormatter.format(start)} – ${dateFormatter.format(end)}`;
  }

  const start = new Date(event.startsAt);
  const end = new Date(event.endsAt);
  const sameDay = formatDateInput(start) === formatDateInput(end);

  return sameDay
    ? `${timeFormatter.format(start)} – ${timeFormatter.format(end)}`
    : `${dateFormatter.format(start)} ${timeFormatter.format(start)} – ${dateFormatter.format(end)} ${timeFormatter.format(end)}`;
}

export function Timeline({ selectedDate, events, selectedEventId, onSelectEvent }: TimelineProps) {
  const selectedKey = formatDateInput(selectedDate);
  const groups = new Map<string, CalendarEvent[]>();

  for (const event of events) {
    const eventDate = timelineDate(event);

    if (eventDate < selectedKey && !eventOccursOnDate(event, selectedDate)) {
      continue;
    }

    const key = eventDate < selectedKey ? selectedKey : eventDate;
    const group = groups.get(key) ?? [];
    group.push(event);
    groups.set(key, group);
  }

  return (
    <section
      className="mx-3 flex min-w-0 flex-col gap-3 border-t border-border px-1 py-4"
      aria-label="Timeline"
    >
      <h2 className="m-0 text-sm font-semibold text-primary">Timeline</h2>

      {groups.size === 0 ? (
        <p className="m-0 text-xs text-tertiary">No upcoming events</p>
      ) : (
        <div className="flex flex-col gap-4">
          {Array.from(groups.entries()).map(([key, group]) => (
            <section key={key}>
              <h3 className="mb-2 mt-0 text-xs font-medium text-secondary">
                {dayFormatter.format(calendarDateToLocalDate(key))}
              </h3>

              <ul className="m-0 flex list-none flex-col gap-1 p-0">
                {group.sort(compareEvents).map((event) => {
                  const occurrenceDate = eventOccursOnDate(event, selectedDate)
                    ? selectedDate
                    : getEventStart(event);

                  return (
                    <li key={event.id}>
                      <button
                        type="button"
                        className="flex min-h-control-regular compact:min-h-control-touch pointer-coarse:min-h-control-touch w-full min-w-0 items-start gap-2 rounded-control border-0 bg-transparent px-1 py-1 text-left text-primary cursor-pointer hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus data-[selected=true]:bg-accent-subtle"
                        data-selected={event.id === selectedEventId}
                        aria-pressed={event.id === selectedEventId}
                        onClick={() => onSelectEvent(event, occurrenceDate)}
                        onDoubleClick={() => onSelectEvent(event, occurrenceDate, true)}
                      >
                        <span
                          className="mt-1.5 size-[7px] shrink-0 rounded-round bg-accent"
                          aria-hidden="true"
                        />
                        <span className="flex min-w-0 flex-col gap-0.5">
                          <span className="break-words text-sm font-medium">{event.title}</span>
                          <span className="text-xs tabular-nums text-secondary">
                            {formatEventRange(event)}
                          </span>
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </div>
      )}
    </section>
  );
}
