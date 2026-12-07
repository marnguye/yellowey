import { CalendarCommandLine } from "./CalendarCommandLine/CalendarCommandLine";
import { CalendarStatusBar } from "./CalendarStatusBar/CalendarStatusBar";
import type { useCalendarCommands } from "../hooks/useCalendarCommands";

interface CalendarScreenStatusbarProps {
  vimEnabled: boolean;
  keyboard: ReturnType<typeof useCalendarCommands>;
  onToggleVim: () => void;
}

export function CalendarScreenStatusbar({
  vimEnabled,
  keyboard,
  onToggleVim,
}: CalendarScreenStatusbarProps) {
  return (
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
      onToggleVim={onToggleVim}
    />
  );
}
