import type { TimeFormat } from "../../shared/formatters";
import { usePreferences } from "./PreferencesProvider";

export function useTimeFormat(): TimeFormat {
  return usePreferences().preferences.timeFormat;
}
