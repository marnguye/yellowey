import { useLayoutEffect, useRef } from "react";

import { AlignLeft, CalendarDays, Clock, MapPin, Pencil, X } from "lucide-react";

import { Button, IconButton, Separator } from "../../../../design-system/components";

import type { CalendarEvent } from "../../event.types";
import { addCalendarDays, calendarDateToLocalDate, formatDateInput } from "../../utils/eventDate";

interface EventDetailsProps {
  event: CalendarEvent;
  confirmDelete: boolean;
  onEdit: () => void;
  onClose: () => void;
  onRequestDelete: () => void;
  onCancelDelete: () => void;
  onDelete: () => void;
}

const dateFormatter = new Intl.DateTimeFormat("en", {
  dateStyle: "medium",
});

const timeFormatter = new Intl.DateTimeFormat("en-GB", {
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

const PROPERTY_CLASS =
  "grid min-h-control-regular grid-cols-[16px_52px_minmax(0,1fr)] items-center gap-2 px-2 text-sm";

export function EventDetails({
  event,
  confirmDelete,
  onEdit,
  onClose,
  onRequestDelete,
  onCancelDelete,
  onDelete,
}: EventDetailsProps) {
  const cancelDeleteRef = useRef<HTMLDivElement>(null);
  const deleteButtonRef = useRef<HTMLDivElement>(null);
  const wasConfirmingDelete = useRef(false);

  const start = event.allDay ? calendarDateToLocalDate(event.startsAt) : new Date(event.startsAt);
  const endDate = event.allDay
    ? calendarDateToLocalDate(addCalendarDays(event.endsAt, -1))
    : new Date(event.endsAt);
  const sameDay = formatDateInput(start) === formatDateInput(endDate);

  useLayoutEffect(() => {
    if (confirmDelete) {
      cancelDeleteRef.current?.querySelector("button")?.focus({ preventScroll: true });
      wasConfirmingDelete.current = true;
    } else if (wasConfirmingDelete.current) {
      deleteButtonRef.current?.querySelector("button")?.focus({ preventScroll: true });
      wasConfirmingDelete.current = false;
    }
  }, [confirmDelete]);

  return (
    <>
      <header className="flex min-h-[var(--toolbar-height)] shrink-0 items-center justify-between gap-2 border-b border-border px-4 compact:min-h-14">
        <h2 id="event-inspector-title" className="m-0 text-base font-semibold leading-tight">
          Event details
        </h2>

        <div className="flex items-center gap-1">
          <IconButton type="button" icon={Pencil} aria-label="Edit event" onClick={onEdit} />
          <IconButton type="button" icon={X} aria-label="Close event details" onClick={onClose} />
        </div>
      </header>

      <div className="flex min-h-0 min-w-0 flex-1 flex-col gap-4 overflow-y-auto overscroll-contain p-4">
        <h3 className="m-0 break-words px-1 text-[1.375rem] font-semibold leading-tight tracking-tight text-primary">
          {event.title}
        </h3>

        <div className="flex flex-col gap-1">
          {event.allDay ? (
            <div className={PROPERTY_CLASS}>
              <CalendarDays className="size-icon-md text-tertiary" aria-hidden="true" />
              <span className="text-secondary">All day</span>
              <span>
                {dateFormatter.format(start)}
                {!sameDay && ` – ${dateFormatter.format(endDate)}`}
              </span>
            </div>
          ) : (
            <>
              <div className={PROPERTY_CLASS}>
                <CalendarDays className="size-icon-md text-tertiary" aria-hidden="true" />
                <span className="text-secondary">Starts</span>
                <time dateTime={event.startsAt}>
                  {dateFormatter.format(start)} · {timeFormatter.format(start)}
                </time>
              </div>
              <div className={PROPERTY_CLASS}>
                <Clock className="size-icon-md text-tertiary" aria-hidden="true" />
                <span className="text-secondary">Ends</span>
                <time dateTime={event.endsAt}>
                  {sameDay
                    ? timeFormatter.format(endDate)
                    : `${dateFormatter.format(endDate)} · ${timeFormatter.format(endDate)}`}
                </time>
              </div>
            </>
          )}
        </div>

        {event.location && (
          <>
            <Separator />
            <div className="flex items-start gap-2 px-2 text-sm">
              <MapPin className="mt-0.5 size-icon-md shrink-0 text-tertiary" aria-hidden="true" />
              <p className="m-0 min-w-0 whitespace-pre-wrap break-words">{event.location}</p>
            </div>
          </>
        )}

        {event.description && (
          <>
            <Separator />
            <div className="flex items-start gap-2 px-2 text-sm">
              <AlignLeft
                className="mt-0.5 size-icon-md shrink-0 text-tertiary"
                aria-hidden="true"
              />
              <p className="m-0 min-w-0 whitespace-pre-wrap break-words">{event.description}</p>
            </div>
          </>
        )}
      </div>

      <footer className="flex shrink-0 flex-wrap items-center justify-end gap-2 border-t border-border px-4 py-3">
        {confirmDelete ? (
          <div className="flex w-full flex-wrap items-center justify-between gap-3">
            <p className="m-0 text-sm text-primary" role="alert">
              Delete “{event.title}”?
            </p>
            <div className="flex items-center gap-2">
              <div ref={cancelDeleteRef}>
                <Button type="button" variant="neutral" onClick={onCancelDelete}>
                  Cancel
                </Button>
              </div>
              <Button type="button" variant="danger" onClick={onDelete}>
                Delete
              </Button>
            </div>
          </div>
        ) : (
          <>
            <div ref={deleteButtonRef}>
              <Button type="button" variant="danger" onClick={onRequestDelete}>
                Delete event
              </Button>
            </div>
            <Button type="button" variant="neutral" onClick={onEdit}>
              <Pencil aria-hidden="true" />
              Edit event
            </Button>
          </>
        )}
      </footer>
    </>
  );
}
