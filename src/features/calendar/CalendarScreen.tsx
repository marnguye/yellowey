import { useState } from "react";

import { AppShell } from "../../app/layouts/AppShell";
import { useCompactLayout } from "../../shared/useCompactLayout";
import type { CalendarEvent } from "../events/event.types";
import { useCalendarEvents } from "../events/hooks/useCalendarEvents";
import { useEventInspector } from "../events/hooks/useEventInspector";
import type { EventRepository } from "../events/repositories/eventRepository";
import { CalendarCreateButton } from "./components/CalendarCreateButton/CalendarCreateButton";
import { CalendarEventMenu } from "./components/CalendarEventMenu/CalendarEventMenu";
import { CalendarInspector } from "./components/CalendarInspector/CalendarInspector";
import { CalendarSchedulePanel } from "./components/CalendarSchedulePanel/CalendarSchedulePanel";
import { CalendarSidebar } from "./components/CalendarSidebar/CalendarSidebar";
import { CalendarStatusBar } from "./components/CalendarStatusBar/CalendarStatusBar";
import { CalendarStorageNotice } from "./components/CalendarStorageNotice/CalendarStorageNotice";
import { CalendarToolbar } from "./components/CalendarToolbar/CalendarToolbar";
import { MonthView } from "./components/MonthView/MonthView";
import { TimeGrid } from "./components/TimeGrid/TimeGrid";
import { useCalendarCommands } from "./hooks/useCalendarCommands";
import { useCalendarNavigation } from "./hooks/useCalendarNavigation";
import { useCalendarTouch } from "./hooks/useCalendarTouch";
import { getViewCommand } from "./utils/calendarViews";

export function CalendarScreen({ repository }: { repository: EventRepository }) {
  const [vimEnabled, setVimEnabled] = useState(true);
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const compact = useCompactLayout();
  const navigation = useCalendarNavigation();
  const { selectedDate, anchorDate, view, selectVisibleDate } = navigation;
  const inspector = useEventInspector();
  const { state, editing } = inspector;
  const store = useCalendarEvents(repository);
  const { events } = store;
  const run = useCalendarCommands(navigation.commands, inspector, selectedDate, vimEnabled);

  const selectedEventId = state.mode === "details" || state.mode === "edit" ? state.eventId : null;
  const selectedEvent = events.find((event) => event.id === selectedEventId) ?? null;

  function createAt(date: Date, startMinute?: number) {
    if (!editing) {
      selectVisibleDate(date);
      inspector.create(date, startMinute);
    }
  }

  const { gestureRef, slot, menu, closeMenu } = useCalendarTouch({
    onSwipe: (direction) =>
      run(direction === 1 ? "calendar.nextPeriod" : "calendar.previousPeriod"),
    onSelectDay: (date) => {
      selectVisibleDate(date);
      setScheduleOpen(true);
    },
    onCreate: createAt,
  });

  function showEvent(event: CalendarEvent, date: Date, edit = false) {
    if (!editing) {
      selectVisibleDate(date);
      inspector.show(event.id, edit ? "edit" : "details");
    }
  }

  const gridProps = {
    selectedDate,
    events,
    selectedEventId,
    onSelectDate: selectVisibleDate,
    onSelectEvent: showEvent,
  };

  return (
    <AppShell
      sidebar={
        <CalendarSidebar
          selectedDate={selectedDate}
          events={events}
          vimEnabled={vimEnabled}
          selectedEventId={selectedEventId}
          createDisabled={editing}
          onSelectDate={navigation.setSelectedDate}
          onPreviousMonth={() => run("calendar.previousMonth")}
          onNextMonth={() => run("calendar.nextMonth")}
          onCreateEvent={() => run("event.create")}
          onSelectEvent={showEvent}
        />
      }
      toolbar={
        <CalendarToolbar
          selectedDate={selectedDate}
          periodDate={view === "month" ? selectedDate : anchorDate}
          view={view}
          scheduleOpen={scheduleOpen}
          vimEnabled={vimEnabled}
          onSelectDate={navigation.setSelectedDate}
          onToggleSchedule={() => setScheduleOpen((open) => !open)}
          onViewChange={(next) => run(getViewCommand(next))}
          onPrevious={() => run("calendar.previousPeriod")}
          onNext={() => run("calendar.nextPeriod")}
          onToday={() => run("calendar.today")}
        />
      }
      statusbar={
        <CalendarStatusBar
          vimEnabled={vimEnabled}
          editing={editing}
          onToggleVim={() => setVimEnabled((enabled) => !enabled)}
        />
      }
      inspector={
        state.mode !== "closed" ? (
          <CalendarInspector
            state={state}
            inspector={inspector}
            store={store}
            event={selectedEvent}
            compact={compact}
            onSelectDate={selectVisibleDate}
            onRequestDelete={() => run("event.delete")}
          />
        ) : undefined
      }
    >
      <div className="calendar-surface relative flex min-h-0 min-w-0 w-full flex-1 flex-col overflow-hidden bg-background short:flex-row">
        <div ref={gestureRef} className="calendar-gestures flex min-h-0 min-w-0 flex-1 flex-col">
          {view === "month" ? (
            <MonthView
              {...gridProps}
              onCreateEvent={createAt}
              onShowMore={() => (compact ? setScheduleOpen(true) : run("calendar.view.day"))}
            />
          ) : (
            <TimeGrid
              {...gridProps}
              view={view}
              anchorDate={anchorDate}
              draft={slot}
              onCreateEvent={createAt}
            />
          )}
        </div>

        {compact && scheduleOpen && (
          <CalendarSchedulePanel
            selectedDate={selectedDate}
            events={events}
            selectedEventId={selectedEventId}
            onSelectEvent={showEvent}
            onClose={() => setScheduleOpen(false)}
          />
        )}

        {compact && state.mode === "closed" && (
          <CalendarCreateButton onClick={() => run("event.create")} />
        )}

        <CalendarStorageNotice loadState={store.loadState} onRetry={store.retry} />

        {menu && (
          <CalendarEventMenu
            target={menu}
            onClose={closeMenu}
            onEdit={(eventId) => inspector.show(eventId, "edit")}
            onDelete={inspector.confirmDelete}
          />
        )}
      </div>
    </AppShell>
  );
}
