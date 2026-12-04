import { useMemo, useState } from "react";
import { Plus } from "lucide-react";

import { AppShell } from "../../app/layouts/AppShell";
import { useKeyboard } from "../../app/keyboard/useKeyboard";

import type { CommandId, CommandRegistry } from "../../app/commands/command.types";

import { IconButton } from "../../design-system/components";

import { EventInspector } from "../events/components/EventInspector/EventInspector";
import { useCalendarEvents } from "../events/hooks/useCalendarEvents";

import { CalendarSidebar } from "./components/CalendarSidebar/CalendarSidebar";
import { CalendarToolbar } from "./components/CalendarToolbar/CalendarToolbar";
import { MonthView } from "./components/MonthView/MonthView";
import { TimeGrid } from "./components/TimeGrid/TimeGrid";

import { useCalendarNavigation } from "./hooks/useCalendarNavigation";

import { getMinuteOfDay } from "./utils/timeGridLayout";

import type { CalendarView } from "./calendar.types";

interface EventDraft {
  date: Date;
  startTime: string;
  endTime: string;
}

const VIEW_COMMANDS: Record<CalendarView, CommandId> = {
  day: "calendar.view.day",
  week: "calendar.view.week",
  month: "calendar.view.month",
};

function formatTimeInput(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const remaining = minutes % 60;

  return `${String(hours).padStart(2, "0")}:${String(remaining).padStart(2, "0")}`;
}

function createEventDraft(date: Date, startMinute = 540): EventDraft {
  const day = new Date(date);

  day.setHours(0, 0, 0, 0);

  const normalizedStart = Math.max(0, Math.min(1438, Math.floor(startMinute)));

  const endMinute = Math.min(normalizedStart + 60, 1439);

  return {
    date: day,
    startTime: formatTimeInput(normalizedStart),
    endTime: formatTimeInput(endMinute),
  };
}

export function CalendarScreen() {
  const [vimEnabled, setVimEnabled] = useState(true);

  const [eventDraft, setEventDraft] = useState<EventDraft | null>(null);

  const editorOpen = eventDraft !== null;

  const {
    selectedDate,
    setSelectedDate,
    view,
    commands: navigationCommands,
  } = useCalendarNavigation();

  const { events, createEvent } = useCalendarEvents();

  const commands = useMemo<CommandRegistry>(
    () => ({
      ...navigationCommands,

      "event.create": {
        label: "New event",
        enabled: !editorOpen,

        execute: () => {
          setEventDraft((current) => current ?? createEventDraft(selectedDate));
        },
      },
    }),
    [navigationCommands, selectedDate, editorOpen],
  );

  useKeyboard({
    commands,
    enabled: vimEnabled && !editorOpen,
  });

  function executeCommand(id: CommandId) {
    const command = commands[id];

    if (command && command.enabled !== false) {
      command.execute();
    }
  }

  function openEventAtDate(date: Date) {
    if (editorOpen) {
      return;
    }

    const draft = createEventDraft(date);

    setSelectedDate(draft.date);
    setEventDraft(draft);
  }

  function openEventAtTime(date: Date) {
    if (editorOpen) {
      return;
    }

    const draft = createEventDraft(date, getMinuteOfDay(date));

    setSelectedDate(draft.date);
    setEventDraft(draft);
  }

  function closeEventInspector() {
    setEventDraft(null);
  }

  return (
    <AppShell
      sidebar={
        <CalendarSidebar
          selectedDate={selectedDate}
          events={events}
          vimEnabled={vimEnabled}
          onSelectDate={setSelectedDate}
          onPreviousMonth={() => executeCommand("calendar.previousMonth")}
          onNextMonth={() => executeCommand("calendar.nextMonth")}
          onCreateEvent={() => executeCommand("event.create")}
        />
      }
      toolbar={
        <>
          <CalendarToolbar
            selectedDate={selectedDate}
            view={view}
            onViewChange={(nextView) => executeCommand(VIEW_COMMANDS[nextView])}
            onPrevious={() => executeCommand("calendar.previousPeriod")}
            onNext={() => executeCommand("calendar.nextPeriod")}
            onToday={() => executeCommand("calendar.today")}
          />

          <span className="hidden shrink-0 self-start max-[768px]:inline-grid">
            <IconButton
              className="shrink-0"
              icon={Plus}
              size="touch"
              aria-label="New event"
              disabled={editorOpen}
              onClick={() => executeCommand("event.create")}
            />
          </span>
        </>
      }
      statusbar={
        <>
          <button
            type="button"
            className="inline-flex min-h-6 items-center rounded-sm bg-transparent px-2 font-mono text-xs text-secondary cursor-pointer hover:bg-surface-hover hover:text-primary"
            aria-pressed={vimEnabled}
            aria-label="Vim keyboard mode"
            onClick={() => setVimEnabled((enabled) => !enabled)}
          >
            {!vimEnabled ? "Vim off" : editorOpen ? "Insert" : "Normal"}
          </button>

          {vimEnabled && !editorOpen && (
            <span className="font-mono text-xs whitespace-nowrap text-tertiary">
              h j k l · H L · d w m · a · t
            </span>
          )}
        </>
      }
      inspector={
        eventDraft ? (
          <EventInspector
            selectedDate={eventDraft.date}
            initialStartTime={eventDraft.startTime}
            initialEndTime={eventDraft.endTime}
            onClose={closeEventInspector}
            onCreate={createEvent}
          />
        ) : undefined
      }
    >
      <div className="flex min-h-0 min-w-0 w-full flex-1 flex-col overflow-hidden bg-background">
        {view === "month" ? (
          <MonthView
            selectedDate={selectedDate}
            events={events}
            onSelectDate={setSelectedDate}
            onCreateEvent={openEventAtDate}
          />
        ) : (
          <TimeGrid
            view={view}
            selectedDate={selectedDate}
            events={events}
            onSelectDate={setSelectedDate}
            onCreateEvent={openEventAtTime}
          />
        )}
      </div>
    </AppShell>
  );
}
