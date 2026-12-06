import { useRef, useState } from "react";

import { AppShell } from "../../app/layouts/AppShell";
import { useCompactLayout } from "../../shared/useCompactLayout";
import type { CalendarEvent } from "../events/event.types";
import { useCalendarEvents } from "../events/hooks/useCalendarEvents";
import { useEventOverlay } from "../events/hooks/useEventOverlay";
import type { EventRepository } from "../events/repositories/eventRepository";
import { createEventDraft } from "../events/utils/eventForm";
import { CalendarCreateButton } from "./components/CalendarCreateButton/CalendarCreateButton";
import { CalendarEventMenu } from "./components/CalendarEventMenu/CalendarEventMenu";
import { CalendarEventOverlay } from "./components/CalendarEventOverlay/CalendarEventOverlay";
import { CalendarManipulationFeedback } from "./components/CalendarManipulationFeedback/CalendarManipulationFeedback";
import { CalendarSchedulePanel } from "./components/CalendarSchedulePanel/CalendarSchedulePanel";
import { CalendarSidebar } from "./components/CalendarSidebar/CalendarSidebar";
import { CalendarStatusBar } from "./components/CalendarStatusBar/CalendarStatusBar";
import { CalendarStorageNotice } from "./components/CalendarStorageNotice/CalendarStorageNotice";
import { CalendarToolbar } from "./components/CalendarToolbar/CalendarToolbar";
import { MonthView } from "./components/MonthView/MonthView";
import { TimeGrid } from "./components/TimeGrid/TimeGrid";
import { useCalendarCommands } from "./hooks/useCalendarCommands";
import { useCalendarManipulation } from "./hooks/useCalendarManipulation";
import { useCalendarNavigation } from "./hooks/useCalendarNavigation";
import { useCalendarTouch } from "./hooks/useCalendarTouch";
import { useEventReschedule } from "./hooks/useEventReschedule";
import { selectionToDraft } from "./utils/calendarSelection";
import { calendarDateToLocalDate, getDateKey } from "../../shared/calendarDate";
import { getViewCommand } from "./utils/calendarViews";

export function CalendarScreen({ repository }: { repository: EventRepository }) {
  const [vimEnabled, setVimEnabled] = useState(true);
  const [scheduleOpen, setScheduleOpen] = useState(false);

  const gestureRef = useRef<HTMLDivElement>(null);

  const compact = useCompactLayout();
  const navigation = useCalendarNavigation();
  const { selectedDate, anchorDate, view, selectVisibleDate } = navigation;

  const overlay = useEventOverlay();
  const { state, editing } = overlay;

  const store = useCalendarEvents(repository);
  const { events } = store;

  const reschedule = useEventReschedule(events, store.updateEvent);
  const dragEnabled = !reschedule.pending && store.loadState.status === "ready";

  const manipulation = useCalendarManipulation({
    rootRef: gestureRef,
    events,
    enabled: dragEnabled,
    onCommit: (before, input) => void reschedule.reschedule(before, input),
    onSelectRange: (selection, releaseDate) => {
      selectVisibleDate(calendarDateToLocalDate(releaseDate));
      overlay.create(selectionToDraft(selection), releaseDate);
    },
  });
  const manipulating = Boolean(manipulation.state);
  const dragPreview = manipulation.state?.preview ?? reschedule.pending;
  const draggingEventId = manipulation.state?.eventId ?? reschedule.pending?.id ?? null;

  const run = useCalendarCommands(navigation.commands, overlay, selectedDate, vimEnabled);

  const selectedEventId = state.mode === "details" || state.mode === "edit" ? state.eventId : null;

  function createAt(date: Date, startMinute?: number) {
    if (!manipulating) {
      selectVisibleDate(date);
      overlay.create(createEventDraft(date, startMinute));
    }
  }

  const { slot, menu, closeMenu, resizeEventId, resize } = useCalendarTouch({
    gestureRef,

    onSwipe: (direction) =>
      run(direction === 1 ? "calendar.nextPeriod" : "calendar.previousPeriod"),

    onSelectDay: (date) => {
      selectVisibleDate(date);
      setScheduleOpen(true);
    },

    onCreate: createAt,

    onDrag: dragEnabled ? manipulation.onDrag : undefined,
  });

  function showEvent(
    event: CalendarEvent,
    date: Date,
    edit = false,
    source: "calendar" | "timeline" = "calendar",
  ) {
    if (!manipulating) {
      selectVisibleDate(date);
      overlay.show(event.id, { source, date: getDateKey(date) }, edit ? "edit" : "details");
    }
  }

  function showTimelineEvent(event: CalendarEvent, date: Date, edit?: boolean) {
    showEvent(event, date, edit, "timeline");
  }

  const gridProps = {
    selectedDate,
    events,
    selectedEventId,
    onSelectDate: selectVisibleDate,
    onSelectEvent: showEvent,
  };

  return (
    <CalendarEventOverlay
      overlay={overlay}
      store={store}
      compact={compact}
      onSelectDate={selectVisibleDate}
      onRequestDelete={() => run("event.delete")}
    >
      <AppShell
        sidebar={
          <CalendarSidebar
            selectedDate={selectedDate}
            events={events}
            vimEnabled={vimEnabled}
            selectedEventId={selectedEventId}
            createDisabled={manipulating}
            onSelectDate={navigation.setSelectedDate}
            onPreviousMonth={() => run("calendar.previousMonth")}
            onNextMonth={() => run("calendar.nextMonth")}
            onCreateEvent={() => run("event.create")}
            onSelectEvent={showTimelineEvent}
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
      >
        <div className="calendar-surface relative flex min-h-0 min-w-0 w-full flex-1 flex-col overflow-hidden bg-background short:flex-row">
          <div ref={gestureRef} className="calendar-gestures flex min-h-0 min-w-0 flex-1 flex-col">
            {view === "month" ? (
              <MonthView
                {...gridProps}
                selection={manipulation.state?.selection ?? null}
                onCreateEvent={createAt}
                onShowMore={() => (compact ? setScheduleOpen(true) : run("calendar.view.day"))}
              />
            ) : (
              <TimeGrid
                {...gridProps}
                view={view}
                anchorDate={anchorDate}
                slot={editing || manipulation.state?.selection ? null : slot}
                selection={manipulation.state?.selection ?? null}
                onCreateEvent={createAt}
                dragPreview={dragPreview}
                draggingEventId={draggingEventId}
                resizeEventId={resizeEventId}
              />
            )}
          </div>

          {compact && scheduleOpen && (
            <CalendarSchedulePanel
              selectedDate={selectedDate}
              events={events}
              selectedEventId={selectedEventId}
              onSelectEvent={showTimelineEvent}
              onClose={() => setScheduleOpen(false)}
            />
          )}

          {compact && state.mode === "closed" && !manipulating && (
            <CalendarCreateButton onClick={() => run("event.create")} />
          )}

          <CalendarManipulationFeedback
            manipulation={manipulation.state}
            notice={reschedule.notice}
            onUndo={() => void reschedule.undo()}
            onDismiss={reschedule.dismiss}
          />

          <CalendarStorageNotice loadState={store.loadState} onRetry={store.retry} />

          {menu && (
            <CalendarEventMenu
              target={menu}
              onClose={closeMenu}
              onEdit={(eventId) =>
                overlay.show(eventId, { source: "calendar", date: getDateKey(menu.date) }, "edit")
              }
              onDelete={(eventId) =>
                overlay.confirmDelete(eventId, { source: "calendar", date: getDateKey(menu.date) })
              }
              onResize={
                view !== "month" && !events.find((event) => event.id === menu.eventId)?.allDay
                  ? resize
                  : undefined
              }
            />
          )}
        </div>
      </AppShell>
    </CalendarEventOverlay>
  );
}
