import { useContext, useEffect, useMemo, useState } from "react";

import type { CommandId, CommandRegistry } from "../../../app/commands/command.types";
import type { SidebarPanel } from "../../../app/layouts/useSidebarLayout";
import { usePreferences } from "../../../app/preferences/PreferencesProvider";
import { useKeyboard } from "../../../app/keyboard/useKeyboard";
import type { KeyboardContext, KeyboardMode } from "../../../app/keyboard/keyboardEngine";
import { getDateKey } from "../../../shared/calendarDate";
import type { CalendarEvent } from "../../events/event.types";
import type { EventOverlayController } from "../../events/hooks/useEventOverlay";
import { pasteEventDraft } from "../../events/utils/eventClipboard";
import type { CommandLineAction } from "../utils/calendarCommandLine";
import { createInterfaceCommands } from "../utils/calendarInterfaceCommands";
import { createEventCommands } from "../utils/calendarEventCommands";
import { useCalendarCursor } from "./useCalendarCursor";
import type { useCalendarNavigation } from "./useCalendarNavigation";
import { useEventClipboard } from "./useEventClipboard";
import { useEventFocus } from "./useEventFocus";
import type { useEventReschedule } from "./useEventReschedule";
import { getVisualSelection, useVisualSelection } from "./useVisualSelection";
import { CalendarVisibleHoursContext } from "../context/calendarVisibleHoursContext";
import { useApplicationOperationLock } from "../../../shared/useApplicationOperationLock";

interface CalendarCommandsOptions {
  navigation: ReturnType<typeof useCalendarNavigation>;
  overlay: EventOverlayController;
  events: readonly CalendarEvent[];
  reschedule: ReturnType<typeof useEventReschedule>;
  toggleSidebar: () => void;
  sidebarAvailable: boolean;
  manipulating: boolean;
  panelOpen: boolean;
  sidebarResizing: boolean;
  onOpenPanel: (panel: Exclude<SidebarPanel, "calendar">) => void;
  onClosePanel: () => void;
}

export function useCalendarCommands({
  navigation,
  overlay,
  events,
  reschedule,
  toggleSidebar,
  sidebarAvailable,
  manipulating,
  panelOpen,
  sidebarResizing,
  onOpenPanel,
  onClosePanel,
}: CalendarCommandsOptions) {
  const installationLocked = useApplicationOperationLock();
  const { vimEnabled, eventDuration, visibleHours } = usePreferences().preferences;
  const { expand } = useContext(CalendarVisibleHoursContext);
  const { selectedDate, view, selectVisibleDate } = navigation;
  const { state, editing } = overlay;

  const [commandLineOpen, setCommandLineOpen] = useState(false);

  if (!vimEnabled && commandLineOpen) {
    setCommandLineOpen(false);
  }

  const clipboard = useEventClipboard();
  const visual = useVisualSelection(view, editing || manipulating || !vimEnabled);
  const lineWise = visual.mode === "visualLine";

  const cursor = useCalendarCursor({
    selectedDate,
    view,
    lineWise,
    selectVisibleDate,
  });

  const dateKey = getDateKey(selectedDate);

  const cursorPoint = useMemo(
    () => ({ date: dateKey, minute: cursor.minute }),
    [dateKey, cursor.minute],
  );

  const focus = useEventFocus({
    events,
    cursor: { date: selectedDate, minute: cursor.minute },
    onReveal: (target) => {
      if (
        !visibleHours.fullDay &&
        (target.minute < visibleHours.startHour * 60 || target.minute >= visibleHours.endHour * 60)
      ) {
        expand();
      }

      selectVisibleDate(target.date);
      cursor.setMinute(target.minute);
    },
  });

  if (!vimEnabled && focus.scope) {
    focus.leaveScope();
  }

  const selection = useMemo(
    () => getVisualSelection(visual.active, view, cursorPoint),
    [visual.active, view, cursorPoint],
  );

  const overlayEventId = state.mode === "details" || state.mode === "edit" ? state.eventId : null;

  const selectedEventId = overlayEventId ?? focus.focusedId;
  const selectedEvent = events.find((event) => event.id === selectedEventId) ?? null;

  const mode: KeyboardMode = editing
    ? overlay.editorKeyboard.mode
    : commandLineOpen
      ? "command"
      : (visual.mode ?? "normal");
  const context: KeyboardContext = editing ? "eventEditor" : "calendar";

  const pastedDraft = clipboard.item
    ? pasteEventDraft(clipboard.item, dateKey, cursor.minute)
    : null;

  const sidebarBusy = manipulating || sidebarResizing || Boolean(reschedule.pending);
  const sidebarEnabled = sidebarAvailable && !sidebarBusy;

  const commands: CommandRegistry = {
    ...navigation.commands,
    ...cursor.commands,
    ...createEventCommands({
      overlay,
      selectedEvent,
      selectedDate,
      minute: cursor.minute,
      duration: eventDuration,
      pastedDraft,
      busy: editing || manipulating,
      copy: clipboard.copy,
      reschedule,
      focus,
    }),
    "event.escape": {
      label: "Cancel",
      enabled:
        !manipulating &&
        (commandLineOpen ||
          state.mode !== "closed" ||
          visual.mode !== null ||
          focus.scope ||
          focus.focusedId !== null ||
          panelOpen),
      execute: () => {
        if (state.mode !== "closed") return overlay.escape();
        if (commandLineOpen) return setCommandLineOpen(false);
        if (visual.mode) return visual.clear();
        if (focus.scope) return focus.leaveScope();
        if (focus.focusedId !== null) return focus.clear();
        if (panelOpen) onClosePanel();
      },
    },
    ...createInterfaceCommands({
      visual,
      cursorPoint,
      selection,
      overlay,
      dateKey,
      busy: editing || manipulating,
      panelsAvailable: !editing && !sidebarBusy,
      sidebarEnabled,
      toggleSidebar,
      openCommandLine: () => setCommandLineOpen(true),
      onOpenPanel,
    }),
  };

  const { clear: clearSelection } = visual;

  useEffect(() => {
    window.addEventListener("pointerdown", clearSelection, true);

    return () => window.removeEventListener("pointerdown", clearSelection, true);
  }, [clearSelection]);

  const { pending } = useKeyboard({
    commands,
    enabled: vimEnabled && !editing && !manipulating && !installationLocked,
    mode,
  });

  function run(id: CommandId) {
    const command = commands[id];
    if (!installationLocked && command && command.enabled !== false) command.execute();
  }

  function executeCommandLine(action: CommandLineAction) {
    setCommandLineOpen(false);

    if (action.type === "goto") {
      selectVisibleDate(action.date);
      return;
    }

    run(action.id);
  }

  return {
    run,
    context,
    mode,
    pending:
      context === "eventEditor"
        ? vimEnabled
          ? overlay.editorKeyboard.sequence.pending
          : ""
        : pending,
    selection,
    selectedEventId,
    eventFocusScope: focus.scope,
    cursorMinute: cursor.minute,
    setCursorMinute: cursor.setMinute,
    selectEvent: focus.select,
    commandLine: {
      open: commandLineOpen,
      execute: executeCommandLine,
      cancel: () => setCommandLineOpen(false),
    },
  };
}
