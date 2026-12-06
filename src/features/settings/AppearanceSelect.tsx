import { usePreferences } from "../../app/preferences/PreferencesProvider";
import { Select } from "../../design-system/components";
import { APPEARANCE_OPTIONS } from "./settingsOptions";

interface AppearanceSelectProps {
  size?: "compact" | "regular";
}

export function AppearanceSelect({ size = "regular" }: AppearanceSelectProps) {
  const { preferences, update } = usePreferences();

  return (
    <Select
      label="Theme"
      size={size}
      value={preferences.appearance}
      options={APPEARANCE_OPTIONS}
      onChange={(appearance) => update({ appearance })}
    />
  );
}
