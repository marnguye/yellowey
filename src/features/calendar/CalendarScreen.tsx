import { useEffect, useRef, useState } from "react";

import { useApplicationCommands } from "../../app/commands/useApplicationCommands";
import {
  formatApplicationShortcut,
  isApplePlatform,
} from "../../app/keyboard/applicationShortcuts";
import { AppShell } from "../../app/layouts/AppShell";
import { useSidebarLayout } from "../../app/layouts/useSidebarLayout";
import { usePanelFocusRestore } from "../../app/layouts/usePanelFocusRestore";
import { usePreferences } from "../../app/preferences/PreferencesProvider";
import { getStartupView } from "../../app/preferences/preferences";
import { calendarDateToLocalDate } from "../../shared/calendarDate";
import { useCompactLayout } from "../../shared/useCompactLayout";
import { useCalendarEvents } from "../events/hooks/useCalendarEvents";
import { useEventOverlay } from "../events/hooks/useEventOverlay";
import type { EventRepository } from "../events/repositories/eventRepository";
import { CalendarCommandLine } from "./components/CalendarCommandLine/CalendarCommandLine";
import { CalendarEventOverlay } from "./components/CalendarEventOverlay/CalendarEventOverlay";
import { CalendarPanelContent } from "./components/CalendarPanels/CalendarPanelContent";
import { CalendarSidebarPanels } from "./components/CalendarPanels/CalendarSidebarPanels";
import { CalendarStatusBar } from "./components/CalendarStatusBar/CalendarStatusBar";
import { CalendarToolbar } from "./components/CalendarToolbar/CalendarToolbar";
import { CalendarWorkspace } from "./components/CalendarWorkspace/CalendarWorkspace";
import { useCalendarCommands } from "./hooks/useCalendarCommands";
import { useCalendarEventActions } from "./hooks/useCalendarEventActions";
import { useCalendarManipulation } from "./hooks/useCalendarManipulation";
import { useCalendarNavigation } from "./hooks/useCalendarNavigation";
import { useCalendarTouch } from "./hooks/useCalendarTouch";
import { useEventReschedule } from "./hooks/useEventReschedule";
import { selectionToDraft } from "./utils/calendarSelection";
import { getViewCommand } from "./utils/calendarViews";
import { CalendarVisibleHoursProvider } from "./context/calendarVisibleHoursContext";

export function CalendarScreen({ repository }: { repository: EventRepository }) {
  return (
    <CalendarVisibleHoursProvider>
      <CalendarScreenContent repository={repository} />
    </CalendarVisibleHoursProvider>
  );
}

function CalendarScreenContent({ repository }: { repository: EventRepository }) {
  const compact = useCompactLayout();
  const { preferences, update } = usePreferences();
  const { vimEnabled } = preferences;
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const gestureRef = useRef<HTMLDivElement>(null);

  const navigation = useCalendarNavigation(getStartupView(preferences));
  const { selectedDate, anchorDate, view, selectVisibleDate } = navigation;
  const sidebar = useSidebarLayout(compact);
  const overlay = useEventOverlay();
  const store = useCalendarEvents(repository);
  const reschedule = useEventReschedule(store.events, store.updateEvent);
  const dragEnabled = !reschedule.pending && store.loadState.status === "ready";

  const manipulation = useCalendarManipulation({
    rootRef: gestureRef,
    events: store.events,
    enabled: dragEnabled,
    onCommit: (before, input) => void reschedule.reschedule(before, input),
    onSelectRange: (selection, releaseDate, releasePoint) => {
      selectVisibleDate(calendarDateToLocalDate(releaseDate));
      overlay.create(selectionToDraft(selection), releaseDate, releasePoint);
    },
  });
  const manipulating = Boolean(manipulation.state);
  const sidebarBusy = manipulating || sidebar.resizing || Boolean(reschedule.pending);
  const panelOpen = sidebar.panel !== "calendar" && (compact || !sidebar.layout.collapsed);

  const keyboard = useCalendarCommands({
    navigation,
    overlay,
    events: store.events,
    reschedule,
    toggleSidebar: sidebar.toggle,
    sidebarAvailable: !compact,
    manipulating,
    panelOpen,
    sidebarResizing: sidebar.resizing,
    onOpenPanel: sidebar.openPanel,
    onClosePanel: sidebar.closePanel,
  });
  const { run } = keyboard;
  const actions = useCalendarEventActions({ navigation, keyboard, overlay, manipulating });

  const touch = useCalendarTouch({
    gestureRef,
    onSwipe: (direction) =>
      run(direction === 1 ? "calendar.nextPeriod" : "calendar.previousPeriod"),
    onSelectDay: (date) => {
      selectVisibleDate(date);
      setScheduleOpen(true);
    },
    onCreate: actions.createAt,
    onDrag: dragEnabled ? manipulation.onDrag : undefined,
  });

  useApplicationCommands(run);
  usePanelFocusRestore(sidebar.panel);

  useEffect(() => update({ lastView: view }), [update, view]);

  const settingsShortcut = formatApplicationShortcut(
    { command: "settings.open", key: ",", description: "" },
    isApplePlatform(),
  );
  const statusbarActive =
    vimEnabled &&
    (keyboard.mode !== "normal" || keyboard.pending !== "" || keyboard.eventFocusScope);

  return (
    <CalendarEventOverlay
      overlay={overlay}
      store={store}
      compact={compact}
      onSelectDate={selectVisibleDate}
      onRequestDelete={() => run("event.delete")}
    >
      <AppShell
        sidebarLayout={sidebar}
        sidebarResizeDisabled={manipulating || Boolean(reschedule.pending)}
        sidebar={
          compact ? undefined : (
            <CalendarSidebarPanels
              sidebar={sidebar}
              disabled={sidebarBusy}
              settingsShortcut={settingsShortcut}
              calendar={{
                selectedDate,
                events: store.events,
                vimEnabled,
                selectedEventId: keyboard.selectedEventId,
                createDisabled: manipulating,
                sections: sidebar.layout.sections,
                onToggleSection: sidebar.toggleSection,
                onSelectDate: navigation.setSelectedDate,
                onPreviousMonth: () => run("calendar.previousMonth"),
                onNextMonth: () => run("calendar.nextMonth"),
                onCreateEvent: () => run("event.create"),
                onSelectEvent: actions.showTimelineEvent,
              }}
            />
          )
        }
        page={
          compact && sidebar.panel !== "calendar" ? (
            <CalendarPanelContent
              panel={sidebar.panel}
              onBack={sidebar.closePanel}
              onOpenPanel={sidebar.openPanel}
            />
          ) : undefined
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
            onOpenSettings={() => run("settings.open")}
            onViewChange={(next) => run(getViewCommand(next))}
            onPrevious={() => run("calendar.previousPeriod")}
            onNext={() => run("calendar.nextPeriod")}
            onToday={() => run("calendar.today")}
            sidebarCollapsed={sidebar.layout.collapsed}
            sidebarToggleDisabled={sidebarBusy}
            onToggleSidebar={sidebar.toggle}
          />
        }
        statusbarActive={statusbarActive}
        statusbar={
          <CalendarStatusBar
            vimEnabled={vimEnabled}
            mode={keyboard.mode}
            pending={keyboard.pending}
            eventFocus={keyboard.eventFocusScope}
            commandLine={
              <CalendarCommandLine
                onExecute={keyboard.commandLine.execute}
                onCancel={keyboard.commandLine.cancel}
              />
            }
            onToggleVim={() => update({ vimEnabled: !vimEnabled })}
          />
        }
      >
        <CalendarWorkspace
          navigation={navigation}
          keyboard={keyboard}
          store={store}
          overlay={overlay}
          reschedule={reschedule}
          manipulation={manipulation}
          touch={touch}
          actions={actions}
          gestureRef={gestureRef}
          compact={compact}
          vimEnabled={vimEnabled}
          scheduleOpen={scheduleOpen}
          onScheduleOpenChange={setScheduleOpen}
        />
      </AppShell>
    </CalendarEventOverlay>
  );
}
