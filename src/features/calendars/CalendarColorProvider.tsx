import { useMemo, type ReactNode } from "react";

import type { Calendar } from "./calendar.types";
import { normalizeCalendarColor } from "./calendarColor";
import { CalendarColorContext } from "./calendarColorContext";

interface CalendarColorProviderProps {
  calendars: readonly Calendar[];
  children: ReactNode;
}

export function CalendarColorProvider({ calendars, children }: CalendarColorProviderProps) {
  const colors = useMemo(
    () =>
      new Map(calendars.map((calendar) => [calendar.id, normalizeCalendarColor(calendar.color)])),
    [calendars],
  );

  return <CalendarColorContext.Provider value={colors}>{children}</CalendarColorContext.Provider>;
}
