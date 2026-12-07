import { usePreferences } from "./PreferencesProvider";

export function useDateFormat() {
  return usePreferences().preferences.dateFormat;
}
