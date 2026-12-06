import type { WeekStart } from "../../shared/calendarDate";
import { usePreferences } from "./PreferencesProvider";

export function useWeekStart(): WeekStart {
  return usePreferences().preferences.firstDayOfWeek === "sunday" ? 0 : 1;
}
