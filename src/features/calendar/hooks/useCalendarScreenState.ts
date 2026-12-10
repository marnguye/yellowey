import { useEffect, useRef, useState } from "react";

import {
  formatApplicationShortcut,
  isApplePlatform,
  SEARCH_SHORTCUT,
  SETTINGS_SHORTCUT,
} from "../../../app/keyboard/applicationShortcuts";
import { useSidebarLayout } from "../../../app/layouts/useSidebarLayout";
import { usePanelFocusRestore } from "../../../app/layouts/usePanelFocusRestore";
import { usePreferences } from "../../../app/preferences/PreferencesProvider";
import { getStartupView } from "../../../app/preferences/preferences";
import { calendarDateToLocalDate } from "../../../shared/calendarDate";
import { formatSearchEventDate } from "../utils/formatSearchEventDate";
import { getEventStart } from "../../events/utils/eventRange";
import { useGlobalSearch } from "../../../app/search/hooks/useGlobalSearch";
import { useCompactLayout } from "../../../shared/useCompactLayout";
import { useCalendarEvents } from "../../events/hooks/useCalendarEvents";
import { useEventOverlay } from "../../events/hooks/useEventOverlay";
import type { EventRepository } from "../../events/repositories/eventRepository";
import type { CalendarRepository } from "../../calendars/calendarRepository";
import { useCalendars } from "../../calendars/useCalendars";
import { useVisibleCalendarEvents } from "./useVisibleCalendarEvents";
import { useCalendarCommands } from "./useCalendarCommands";
import { useCalendarEventActions } from "./useCalendarEventActions";
import { useCalendarManipulation } from "./useCalendarManipulation";
import { useCalendarNavigation } from "./useCalendarNavigation";
import { useCalendarTouch } from "./useCalendarTouch";
import { useEventReschedule } from "./useEventReschedule";
import { useCalendarUpdateSafety } from "./useCalendarUpdateSafety";
import { useCalendarApplicationCommands } from "./useCalendarApplicationCommands";
import { selectionToDraft } from "../utils/calendarSelection";
import { useCalendarZoom } from "./useCalendarZoom";
import { DEFAULT_CALENDAR_ZOOM_MODE } from "../utils/calendarZoomConfig";

export function useCalendarScreenState(
  repository: EventRepository,
  calendarRepository: CalendarRepository,
) {
  const compact = useCompactLayout();
  const { preferences, update } = usePreferences();
  const { vimEnabled } = preferences;
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const gestureRef = useRef<HTMLDivElement>(null);
  const navigation = useCalendarNavigation(getStartupView(preferences));
  const { selectedDate, anchorDate, view, selectVisibleDate } = navigation;
  const sidebar = useSidebarLayout(compact);
  const overlay = useEventOverlay();
  const store = useCalendarEvents(repository);
  const calendars = useCalendars(calendarRepository);
  const { events: visibleEvents, store: visibleStore } = useVisibleCalendarEvents(
    store,
    calendars.visibleCalendarIds,
  );
  const reschedule = useEventReschedule(visibleEvents, store.updateEvent);
  const dragEnabled = !reschedule.pending && store.loadState.status === "ready";
  const manipulation = useCalendarManipulation({
    rootRef: gestureRef,
    events: visibleEvents,
    enabled: dragEnabled,
    onCommit: (before, input) => void reschedule.reschedule(before, input),
    onSelectRange: (selection, releaseDate, releasePoint) => {
      selectVisibleDate(calendarDateToLocalDate(releaseDate));
      overlay.create(selectionToDraft(selection), releaseDate, releasePoint);
    },
  });
  const manipulating = Boolean(manipulation.state);
  useCalendarUpdateSafety({ overlay, store, reschedule, manipulating });
  const sidebarBusy = manipulating || sidebar.resizing || Boolean(reschedule.pending);
  const panelOpen = sidebar.panel !== "calendar" && (compact || !sidebar.layout.collapsed);
  const keyboard = useCalendarCommands({
    rootRef: gestureRef,
    navigation,
    overlay,
    events: visibleEvents,
    writableCalendarIds: new Set(
      calendars.calendars
        .filter((calendar) => calendar.accessLevel === "owner" || calendar.accessLevel === "writer")
        .map((calendar) => calendar.id),
    ),
    reschedule,
    toggleSidebar: sidebar.toggle,
    sidebarAvailable: !compact,
    manipulating,
    panelOpen,
    sidebarResizing: sidebar.resizing,
    searchOpen,
    onOpenPanel: sidebar.openPanel,
    onClosePanel: sidebar.closePanel,
  });
  const { run } = keyboard;
  const searchBlocked =
    overlay.state.mode !== "closed" ||
    manipulating ||
    sidebar.resizing ||
    Boolean(reschedule.pending) ||
    keyboard.commandLine.open ||
    keyboard.installationLocked ||
    keyboard.mode !== "normal";
  if (searchBlocked && searchOpen) setSearchOpen(false);
  const actions = useCalendarEventActions({ navigation, keyboard, overlay, manipulating });
  const navigationEnabled =
    overlay.state.mode === "closed" &&
    !manipulating &&
    !sidebar.resizing &&
    !reschedule.pending &&
    !keyboard.installationLocked &&
    !searchOpen &&
    !panelOpen &&
    !keyboard.commandLine.open;
  const touch = useCalendarTouch({
    gestureRef,
    navigationEnabled,
    onNavigationStart: keyboard.eventHints.cancel,
    onSwipe: (direction, count = 1) => {
      keyboard.eventHints.cancel();
      navigation.movePage(direction, count);
    },
    onSelectDay: (date) => {
      selectVisibleDate(date);
      setScheduleOpen(true);
    },
    onCreate: actions.createAt,
    onDrag: dragEnabled ? manipulation.onDrag : undefined,
  });
  useCalendarZoom({
    rootRef: gestureRef,
    enabled: navigationEnabled && !touch.slot && !touch.resizeEventId,
    mode: DEFAULT_CALENDAR_ZOOM_MODE,
    view,
    selectedDate,
    setSelectedDate: navigation.setSelectedDate,
    setView: navigation.setView,
    onTransitionStart: keyboard.eventHints.cancel,
  });
  const application = useCalendarApplicationCommands((id) => {
    if (id === "search.open") {
      if (!searchBlocked) {
        setSearchOpen(true);
      }

      return;
    }

    run(id);
  });
  const search = useGlobalSearch({
    open: searchOpen,
    onOpenChange: setSearchOpen,
    events: store.events,
    calendars: calendars.calendars,
    commands: { ...keyboard.commands, ...application.commands },
    blocked: searchBlocked,
    formatEventDate: (event) =>
      formatSearchEventDate(event, preferences.dateFormat, preferences.timeFormat),
    onSelectEvent: (event) => actions.showEvent(event, getEventStart(event)),
    onExecuteCommand: application.dispatch,
  });
  usePanelFocusRestore(sidebar.panel);
  useEffect(() => update({ lastView: view }), [update, view]);

  return {
    compact,
    preferences,
    update,
    vimEnabled,
    scheduleOpen,
    setScheduleOpen,
    gestureRef,
    navigation,
    selectedDate,
    anchorDate,
    view,
    selectVisibleDate,
    sidebar,
    overlay,
    store,
    calendars,
    visibleEvents,
    visibleStore,
    reschedule,
    manipulation,
    manipulating,
    sidebarBusy,
    panelOpen,
    keyboard,
    run,
    actions,
    touch,
    settingsShortcut: formatApplicationShortcut(SETTINGS_SHORTCUT, isApplePlatform()),
    searchShortcut: formatApplicationShortcut(SEARCH_SHORTCUT, isApplePlatform()),
    statusbarActive:
      vimEnabled &&
      (keyboard.context === "eventEditor" ||
        keyboard.mode !== "normal" ||
        keyboard.pending !== "" ||
        keyboard.eventFocusScope ||
        keyboard.eventHints.active),
    searchOpen,
    setSearchOpen,
    searchBlocked,
    search,
    searchLoading: store.loadState.status === "loading" || calendars.loading,
    searchError: store.loadState.status === "failed" ? store.loadState.message : calendars.error,
  };
}
