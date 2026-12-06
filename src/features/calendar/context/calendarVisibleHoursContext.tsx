import { createContext, useState } from "react";
import type { ReactNode } from "react";

export interface CalendarVisibleHoursController {
  expanded: boolean;
  expand: () => void;
  restore: () => void;
}

export const CalendarVisibleHoursContext = createContext<CalendarVisibleHoursController>({
  expanded: false,
  expand: () => undefined,
  restore: () => undefined,
});

export function CalendarVisibleHoursProvider({ children }: { children: ReactNode }) {
  const [expanded, setExpanded] = useState(false);

  return (
    <CalendarVisibleHoursContext.Provider
      value={{
        expanded,
        expand: () => setExpanded(true),
        restore: () => setExpanded(false),
      }}
    >
      {children}
    </CalendarVisibleHoursContext.Provider>
  );
}
