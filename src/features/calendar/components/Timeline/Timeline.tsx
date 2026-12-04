import type { CalendarEvent } from "../../../events/event.types";

interface TimelineProps {
  selectedDate: Date;
  events: readonly CalendarEvent[];
}

const dayFormatter = new Intl.DateTimeFormat("en", {
  weekday: "long",
  month: "short",
  day: "numeric",
});

const timeFormatter = new Intl.DateTimeFormat("en-GB", {
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

export function Timeline({ selectedDate, events }: TimelineProps) {
  const start = new Date(selectedDate);
  start.setHours(0, 0, 0, 0);

  const upcoming = events
    .filter((event) => new Date(event.startsAt) >= start)
    .sort(
      (first, second) => new Date(first.startsAt).getTime() - new Date(second.startsAt).getTime(),
    );

  const groups = new Map<string, CalendarEvent[]>();

  for (const event of upcoming) {
    const date = new Date(event.startsAt);
    const key = date.toDateString();

    const group = groups.get(key);

    if (group) {
      group.push(event);
    } else {
      groups.set(key, [event]);
    }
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
                {dayFormatter.format(new Date(group[0].startsAt))}
              </h3>

              <ul className="m-0 flex list-none flex-col gap-3 p-0">
                {group.map((event) => (
                  <li className="flex min-w-0 items-start gap-2" key={event.id}>
                    <span
                      className="mt-1.5 size-[7px] shrink-0 rounded-round bg-accent"
                      aria-hidden="true"
                    />

                    <div className="flex min-w-0 flex-col gap-0.5">
                      <span className="break-words text-sm font-medium text-primary">
                        {event.title}
                      </span>

                      <span className="text-xs tabular-nums text-secondary">
                        {timeFormatter.format(new Date(event.startsAt))}
                        {" – "}
                        {timeFormatter.format(new Date(event.endsAt))}
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </section>
  );
}
