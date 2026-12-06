import { useContext } from "react";

import { CalendarVisibleHoursContext } from "../../features/calendar/context/calendarVisibleHoursContext";
import { usePreferences } from "./PreferencesProvider";

export function useVisibleHours() {
  const { visibleHours } = usePreferences().preferences;
  const { expanded } = useContext(CalendarVisibleHoursContext);

  const fullDay = visibleHours.fullDay || expanded;
  const startHour = fullDay ? 0 : visibleHours.startHour;

  const endHour = fullDay ? 24 : visibleHours.endHour;

  return {
    fullDay,
    expanded,
    configuredFullDay: visibleHours.fullDay,
    configuredStartMinute: (visibleHours.fullDay ? 0 : visibleHours.startHour) * 60,
    configuredEndMinute: (visibleHours.fullDay ? 24 : visibleHours.endHour) * 60,
    startHour,
    endHour,
    startMinute: startHour * 60,
    endMinute: endHour * 60,
    durationMinutes: (endHour - startHour) * 60,
    hourCount: endHour - startHour,
  };
}
