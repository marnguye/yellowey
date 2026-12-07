import { usePreferences } from "../../../../app/preferences/PreferencesProvider";
import { Select } from "../../../../design-system/components";
import { APPEARANCE_OPTIONS } from "../../utils/settingsOptions";

interface SettingsAppearanceSelectProps {
  size?: "compact" | "regular";
}

export function SettingsAppearanceSelect({ size = "regular" }: SettingsAppearanceSelectProps) {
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
