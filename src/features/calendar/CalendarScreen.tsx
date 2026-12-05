import { useMemo, useRef, useState } from "react";
import { X } from "lucide-react";

import { IconButton } from "../../design-system/components";
import { useCompactLayout } from "../../shared/useCompactLayout";

import { AppShell } from "../../app/layouts/AppShell";
import { useKeyboard } from "../../app/keyboard/useKeyboard";

import type { CommandId, CommandRegistry } from "../../app/commands/command.types";

import { EventInspector } from "../events/components/EventInspector/EventInspector";
import { useCalendarEvents } from "../events/hooks/useCalendarEvents";

import type { CreateEventInput, UpdateEventInput } from "../events/event.types";

import type { EventInspectorState } from "../events/eventInspector.types";
import type { CalendarEvent } from "../events/event.types";
import { getEventStart } from "../events/utils/eventRange";
import { calendarDateToLocalDate } from "../events/utils/eventDate";
import { createEventDraft } from "../events/utils/eventForm";

import { Timeline } from "./components/Timeline/Timeline";
import { useCalendarGestures } from "./hooks/useCalendarGestures";

import { CalendarSidebar } from "./components/CalendarSidebar/CalendarSidebar";
import { CalendarToolbar } from "./components/CalendarToolbar/CalendarToolbar";
import { MonthView } from "./components/MonthView/MonthView";
import { TimeGrid } from "./components/TimeGrid/TimeGrid";

import { useCalendarNavigation } from "./hooks/useCalendarNavigation";

import type { CalendarView } from "./calendar.types";

function viewCommand(view: CalendarView): CommandId {
  return typeof view === "number" ? `calendar.view.${view}days` : `calendar.view.${view}`;
}

function slotMinute(column: HTMLElement, clientY: number): number {
  const bounds = column.getBoundingClientRect();
  const quarter = Math.floor(((clientY - bounds.top) / bounds.height) * 96) || 0;

  return Math.max(0, Math.min(95, quarter)) * 15;
}

export function CalendarScreen() {
  const [vimEnabled, setVimEnabled] = useState(true);

  const [inspector, setInspector] = useState<EventInspectorState>({
    mode: "closed",
  });

  const {
    selectedDate,
    anchorDate,
    setSelectedDate,
    selectVisibleDate,
    view,
    commands: navigationCommands,
  } = useCalendarNavigation();

  const compact = useCompactLayout();
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [slot, setSlot] = useState<{ date: string; minute: number } | null>(null);
  const swipeRef = useRef<HTMLDivElement>(null);

  const { events, createEvent, updateEvent, deleteEvent } = useCalendarEvents();

  const inspectorOpen = inspector.mode !== "closed";

  const isEditing = inspector.mode === "create" || inspector.mode === "edit";

  const selectedEventId =
    inspector.mode === "details" || inspector.mode === "edit" ? inspector.eventId : null;

  const selectedEvent = events.find((event) => event.id === selectedEventId) ?? null;

  const commands = useMemo<CommandRegistry>(
    () => ({
      ...navigationCommands,

      "event.create": {
        label: "New event",
        enabled: !isEditing,

        execute: () => {
          setInspector((current) => {
            if (current.mode === "create" || current.mode === "edit") {
              return current;
            }

            return {
              mode: "create",
              draft: createEventDraft(selectedDate),
            };
          });
        },
      },

      "event.edit": {
        label: "Edit selected event",
        enabled: inspector.mode === "details",
        execute: () => editSelectedEvent(),
      },

      "event.delete": {
        label: "Request deletion of selected event",
        enabled: inspector.mode === "details",
        execute: () =>
          setInspector((current) =>
            current.mode === "details" ? { ...current, deleteConfirmation: true } : current,
          ),
      },

      "event.escape": {
        label: "Close inspector or dismiss confirmation",
        enabled: inspectorOpen,
        execute: () => {
          setInspector((current) => {
            if (current.mode !== "details") {
              return current;
            }

            return current.deleteConfirmation
              ? { mode: "details", eventId: current.eventId }
              : { mode: "closed" };
          });
        },
      },
    }),
    [navigationCommands, selectedDate, isEditing, inspector, inspectorOpen],
  );

  useKeyboard({
    commands,
    enabled: vimEnabled,
  });

  function executeCommand(id: CommandId) {
    const command = commands[id];

    if (command && command.enabled !== false) {
      command.execute();
    }
  }

  useCalendarGestures(swipeRef, {
    onSwipe: (direction) => {
      setSlot(null);
      executeCommand(direction === 1 ? "calendar.nextPeriod" : "calendar.previousPeriod");
    },
    onTap: (target, clientY) => {
      const date = calendarDateToLocalDate(target.dataset.date!);

      if (target.dataset.gesture === "day") {
        selectVisibleDate(date);
        setScheduleOpen(true);
      } else {
        setSlot({ date: target.dataset.date!, minute: slotMinute(target, clientY) });
      }
    },
    onLongPress: (target, clientY) => {
      const date = calendarDateToLocalDate(target.dataset.date!);

      if (target.dataset.gesture === "day") {
        openEventAtDate(date);
      } else {
        openEventAtTime(date, slotMinute(target, clientY));
      }
    },
  });

  function revealEvent(id: string) {
    if (!compact) {
      setInspector({ mode: "details", eventId: id });
      return;
    }

    setInspector({ mode: "closed" });
    requestAnimationFrame(() => {
      document.querySelector(`[data-event-id="${id}"]`)?.scrollIntoView?.({ block: "nearest" });
    });
  }

  function openEventAtDate(date: Date) {
    if (isEditing) {
      return;
    }

    const draft = createEventDraft(date);

    setSlot(null);
    selectVisibleDate(draft.date);

    setInspector({
      mode: "create",
      draft,
    });
  }

  function openEventAtTime(date: Date, startMinute: number) {
    if (isEditing) {
      return;
    }

    const draft = createEventDraft(date, startMinute);

    setSlot(null);
    selectVisibleDate(draft.date);

    setInspector({
      mode: "create",
      draft,
    });
  }

  function closeInspector() {
    setInspector({
      mode: "closed",
    });
  }

  function editSelectedEvent() {
    setInspector((current) =>
      current.mode === "details"
        ? {
            mode: "edit",
            eventId: current.eventId,
          }
        : current,
    );
  }

  function cancelEventEdit() {
    setInspector((current) =>
      current.mode === "edit"
        ? {
            mode: "details",
            eventId: current.eventId,
          }
        : current,
    );
  }

  function handleCreateEvent(input: CreateEventInput) {
    const event = createEvent(input);

    const date = getEventStart(event);
    date.setHours(0, 0, 0, 0);

    selectVisibleDate(date);
    revealEvent(event.id);
  }

  function handleUpdateEvent(id: string, input: UpdateEventInput) {
    updateEvent(id, input);

    const date = input.allDay ? calendarDateToLocalDate(input.startsAt) : new Date(input.startsAt);
    date.setHours(0, 0, 0, 0);

    selectVisibleDate(date);
    revealEvent(id);
  }

  function showEvent(event: CalendarEvent, occurrenceDate: Date, edit = false) {
    if (isEditing) {
      return;
    }

    selectVisibleDate(occurrenceDate);
    setInspector({ mode: edit ? "edit" : "details", eventId: event.id });
  }

  function handleDeleteEvent(id: string) {
    deleteEvent(id);
    setInspector({ mode: "closed" });
  }

  function cancelDeleteConfirmation() {
    setInspector((current) =>
      current.mode === "details" ? { mode: "details", eventId: current.eventId } : current,
    );
  }

  return (
    <AppShell
      sidebar={
        <CalendarSidebar
          selectedDate={selectedDate}
          events={events}
          vimEnabled={vimEnabled}
          selectedEventId={selectedEventId}
          createDisabled={isEditing}
          onSelectDate={setSelectedDate}
          onPreviousMonth={() => executeCommand("calendar.previousMonth")}
          onNextMonth={() => executeCommand("calendar.nextMonth")}
          onCreateEvent={() => executeCommand("event.create")}
          onSelectEvent={showEvent}
        />
      }
      toolbar={
        <CalendarToolbar
          selectedDate={selectedDate}
          periodDate={view === "month" ? selectedDate : anchorDate}
          view={view}
          scheduleOpen={scheduleOpen}
          onSelectDate={setSelectedDate}
          onToggleSchedule={() => setScheduleOpen((open) => !open)}
          vimEnabled={vimEnabled}
          createDisabled={isEditing}
          onViewChange={(nextView) => executeCommand(viewCommand(nextView))}
          onPrevious={() => executeCommand("calendar.previousPeriod")}
          onNext={() => executeCommand("calendar.nextPeriod")}
          onToday={() => executeCommand("calendar.today")}
          onCreateEvent={() => executeCommand("event.create")}
        />
      }
      statusbar={
        <>
          <button
            type="button"
            className="inline-flex min-h-6 cursor-pointer items-center rounded-sm bg-transparent px-2 font-mono text-xs text-secondary hover:bg-surface-hover hover:text-primary"
            aria-pressed={vimEnabled}
            aria-label="Vim keyboard mode"
            onClick={() => setVimEnabled((enabled) => !enabled)}
          >
            {!vimEnabled ? "Vim off" : isEditing ? "Insert" : "Normal"}
          </button>

          {vimEnabled && !isEditing && (
            <span className="whitespace-nowrap font-mono text-xs text-tertiary">
              h j k l · H L · d 2–6 w m · a · e · x · t
            </span>
          )}
        </>
      }
      inspector={
        inspectorOpen ? (
          <EventInspector
            state={inspector}
            event={selectedEvent}
            onClose={closeInspector}
            onEdit={editSelectedEvent}
            onCancelEdit={cancelEventEdit}
            onRequestDelete={() => executeCommand("event.delete")}
            onCancelDelete={cancelDeleteConfirmation}
            onCreate={handleCreateEvent}
            onUpdate={handleUpdateEvent}
            onDelete={handleDeleteEvent}
          />
        ) : undefined
      }
    >
      <div className="calendar-surface flex min-h-0 min-w-0 w-full flex-1 flex-col overflow-hidden bg-background short:flex-row">
        <div ref={swipeRef} className="calendar-gestures flex min-h-0 min-w-0 flex-1 flex-col">
          {view === "month" ? (
            <MonthView
              selectedDate={selectedDate}
              events={events}
              onSelectDate={selectVisibleDate}
              onCreateEvent={openEventAtDate}
              onSelectEvent={showEvent}
              onChangeView={(nextView) => executeCommand(viewCommand(nextView))}
              onShowSchedule={compact ? () => setScheduleOpen(true) : undefined}
              selectedEventId={selectedEventId}
            />
          ) : (
            <TimeGrid
              view={view}
              anchorDate={anchorDate}
              selectedDate={selectedDate}
              draft={slot}
              events={events}
              onSelectDate={selectVisibleDate}
              onCreateEvent={openEventAtTime}
              onSelectEvent={showEvent}
              onEditEvent={(event, date) => showEvent(event, date, true)}
              selectedEventId={selectedEventId}
            />
          )}
        </div>

        {compact && scheduleOpen && (
          <div className="relative max-h-[40%] shrink-0 overflow-y-auto overscroll-contain bg-surface-muted short:max-h-none short:w-64">
            <IconButton
              icon={X}
              size="touch"
              aria-label="Close schedule"
              className="absolute right-1 top-1"
              onClick={() => setScheduleOpen(false)}
            />
            <Timeline
              selectedDate={selectedDate}
              events={events}
              selectedEventId={selectedEventId}
              onSelectEvent={showEvent}
            />
          </div>
        )}
      </div>
    </AppShell>
  );
}
