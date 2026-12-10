import type { Dispatch, SetStateAction } from "react";

import { useGlobalSearch } from "../../../app/search/hooks/useGlobalSearch";
import type { CommandId } from "../../../app/commands/command.types";
import type { CalendarEventActions } from "./useCalendarEventActions";
import type { useCalendarCommands } from "./useCalendarCommands";
import type { useCalendarEvents } from "../../events/hooks/useCalendarEvents";
import type { useCalendars } from "../../calendars/useCalendars";
import type { DateFormat } from "../../../shared/dateFormat";
import type { TimeFormat } from "../../../shared/formatters";
import { getEventStart } from "../../events/utils/eventRange";
import { formatSearchEventDate } from "../utils/formatSearchEventDate";
import { useCalendarApplicationCommands } from "./useCalendarApplicationCommands";

interface CalendarScreenSearchOptions {
  open: boolean;
  setOpen: Dispatch<SetStateAction<boolean>>;
  blocked: boolean;
  keyboard: ReturnType<typeof useCalendarCommands>;
  actions: CalendarEventActions;
  store: ReturnType<typeof useCalendarEvents>;
  calendars: ReturnType<typeof useCalendars>;
  dateFormat: DateFormat;
  timeFormat: TimeFormat;
  run: (id: CommandId) => void;
}

export function useCalendarScreenSearch(options: CalendarScreenSearchOptions) {
  const { open, setOpen, blocked, keyboard, actions, store, calendars, run } = options;
  const application = useCalendarApplicationCommands((id) => {
    if (id === "search.open") {
      if (!blocked) setOpen(true);
      return;
    }
    run(id);
  });
  const search = useGlobalSearch({
    open,
    onOpenChange: setOpen,
    events: store.events,
    calendars: calendars.calendars,
    commands: { ...keyboard.commands, ...application.commands },
    blocked,
    formatEventDate: (event) =>
      formatSearchEventDate(event, options.dateFormat, options.timeFormat),
    onSelectEvent: (event) => actions.showEvent(event, getEventStart(event)),
    onExecuteCommand: application.dispatch,
  });
  return search;
}
