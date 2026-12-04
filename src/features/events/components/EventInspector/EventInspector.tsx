import { useEffect, useRef, useState } from "react";

import type { FormEvent, KeyboardEvent } from "react";

import { CalendarDays, Clock, X } from "lucide-react";

import { Button, IconButton } from "../../../../design-system/components";

import type { CreateEventInput } from "../../event.types";

import "./EventInspector.css";

interface EventInspectorProps {
  selectedDate: Date;
  initialStartTime?: string;
  initialEndTime?: string;
  onClose: () => void;
  onCreate: (input: CreateEventInput) => void;
}

function formatDateInput(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

export function EventInspector({
  selectedDate,
  initialStartTime = "09:00",
  initialEndTime = "10:00",
  onClose,
  onCreate,
}: EventInspectorProps) {
  const formRef = useRef<HTMLFormElement>(null);

  const initialDate = formatDateInput(selectedDate);

  const [title, setTitle] = useState("");
  const [date, setDate] = useState(initialDate);
  const [startTime, setStartTime] = useState(initialStartTime);
  const [endTime, setEndTime] = useState(initialEndTime);

  const [error, setError] = useState("");
  const [confirmDiscard, setConfirmDiscard] = useState(false);

  const isDirty =
    title.length > 0 ||
    date !== initialDate ||
    startTime !== initialStartTime ||
    endTime !== initialEndTime;

  useEffect(() => {
    const previousFocus = document.activeElement;

    formRef.current
      ?.querySelector<HTMLInputElement>("#event-title")
      ?.focus({ preventScroll: true });

    return () => {
      if (previousFocus instanceof HTMLElement && previousFocus.isConnected) {
        previousFocus.focus({ preventScroll: true });
      }
    };
  }, []);

  function requestClose() {
    if (isDirty) {
      setConfirmDiscard(true);
      return;
    }

    onClose();
  }

  function handleKeyDown(event: KeyboardEvent<HTMLFormElement>) {
    if (event.nativeEvent.isComposing) {
      return;
    }

    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();

      if (confirmDiscard) {
        setConfirmDiscard(false);
      } else {
        requestClose();
      }

      return;
    }

    if (event.key === "Enter" && (event.metaKey || event.ctrlKey) && !confirmDiscard) {
      event.preventDefault();

      formRef.current?.requestSubmit();
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (confirmDiscard) {
      return;
    }

    const normalizedTitle = title.trim();

    const startsAt = new Date(`${date}T${startTime}:00`);

    const endsAt = new Date(`${date}T${endTime}:00`);

    if (!normalizedTitle) {
      setError("Enter an event title.");
      return;
    }

    if (!Number.isFinite(startsAt.getTime()) || !Number.isFinite(endsAt.getTime())) {
      setError("Enter a valid date and time.");
      return;
    }

    if (endsAt <= startsAt) {
      setError("End time must be after start time.");
      return;
    }

    try {
      onCreate({
        title: normalizedTitle,
        startsAt: startsAt.toISOString(),
        endsAt: endsAt.toISOString(),
      });

      onClose();
    } catch (error) {
      setError(error instanceof Error ? error.message : "Unable to create event.");
    }
  }

  return (
    <section
      className="flex min-h-0 min-w-0 w-full flex-1 flex-col bg-surface text-primary"
      aria-labelledby="event-inspector-title"
      data-keyboard-ignore
    >
      <form
        ref={formRef}
        className="flex min-h-0 min-w-0 flex-1 flex-col"
        onSubmit={handleSubmit}
        onKeyDown={handleKeyDown}
      >
        <header className="flex min-h-[var(--toolbar-height)] shrink-0 items-center justify-between gap-2 border-b border-border px-4 max-[768px]:min-h-14">
          <h2 id="event-inspector-title" className="m-0 text-base font-semibold leading-tight">
            New event
          </h2>

          <IconButton
            type="button"
            icon={X}
            aria-label="Close event inspector"
            onClick={requestClose}
          />
        </header>

        <div className="flex min-h-0 min-w-0 flex-1 flex-col gap-3 overflow-y-auto overscroll-contain p-4">
          <fieldset
            className="flex min-w-0 flex-col gap-4 border-0 p-0 disabled:opacity-60"
            disabled={confirmDiscard}
          >
            <input
              id="event-title"
              className="event-inspector__title-input min-h-9 w-full min-w-0 rounded-control border border-transparent bg-transparent p-1 text-[1.375rem] font-semibold leading-tight tracking-tight text-primary placeholder:text-tertiary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
              aria-label="Event title"
              value={title}
              placeholder="Event title"
              maxLength={200}
              required
              onChange={(event) => setTitle(event.target.value)}
            />

            <div className="flex flex-col gap-1">
              <label className="grid min-h-control-regular grid-cols-[16px_52px_minmax(0,1fr)] items-center gap-2 rounded-control px-2 text-sm hover:bg-surface-hover pointer-coarse:min-h-control-touch">
                <CalendarDays className="size-icon-md text-tertiary" aria-hidden="true" />

                <span className="text-secondary">Date</span>

                <input
                  className="min-h-control-compact w-full min-w-0 rounded-sm border border-transparent bg-transparent p-1 text-sm tabular-nums text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus pointer-coarse:min-h-control-touch pointer-coarse:text-base"
                  type="date"
                  value={date}
                  required
                  onChange={(event) => setDate(event.target.value)}
                />
              </label>

              <label className="grid min-h-control-regular grid-cols-[16px_52px_minmax(0,1fr)] items-center gap-2 rounded-control px-2 text-sm hover:bg-surface-hover pointer-coarse:min-h-control-touch">
                <Clock className="size-icon-md text-tertiary" aria-hidden="true" />

                <span className="text-secondary">Starts</span>

                <input
                  className="min-h-control-compact w-full min-w-0 rounded-sm border border-transparent bg-transparent p-1 text-sm tabular-nums text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus pointer-coarse:min-h-control-touch pointer-coarse:text-base"
                  type="time"
                  value={startTime}
                  required
                  onChange={(event) => setStartTime(event.target.value)}
                />
              </label>

              <label className="grid min-h-control-regular grid-cols-[16px_52px_minmax(0,1fr)] items-center gap-2 rounded-control px-2 text-sm hover:bg-surface-hover pointer-coarse:min-h-control-touch">
                <Clock className="size-icon-md text-tertiary" aria-hidden="true" />

                <span className="text-secondary">Ends</span>

                <input
                  className="min-h-control-compact w-full min-w-0 rounded-sm border border-transparent bg-transparent p-1 text-sm tabular-nums text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus pointer-coarse:min-h-control-touch pointer-coarse:text-base"
                  type="time"
                  value={endTime}
                  required
                  onChange={(event) => setEndTime(event.target.value)}
                />
              </label>
            </div>
          </fieldset>

          {error && (
            <p className="m-0 text-sm text-danger" role="alert">
              {error}
            </p>
          )}
        </div>

        <footer className="flex shrink-0 flex-col gap-3 border-t border-border px-4 py-3">
          {confirmDiscard ? (
            <div className="flex flex-col gap-3">
              <p className="m-0 text-sm font-medium text-primary" role="alert">
                Discard unsaved changes?
              </p>

              <div className="flex flex-wrap items-center justify-end gap-2">
                <Button type="button" variant="neutral" onClick={() => setConfirmDiscard(false)}>
                  Keep editing
                </Button>

                <Button type="button" variant="danger" onClick={onClose}>
                  Discard
                </Button>
              </div>
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-end gap-2">
                <Button type="button" variant="quiet" onClick={requestClose}>
                  Cancel
                </Button>

                <Button type="submit" variant="accent" disabled={!title.trim()}>
                  Create event
                </Button>
              </div>

              <div className="flex justify-between gap-2 text-xs text-tertiary max-[768px]:hidden">
                <span>Esc to close</span>
                <span>⌘ Enter to save</span>
              </div>
            </>
          )}
        </footer>
      </form>
    </section>
  );
}
