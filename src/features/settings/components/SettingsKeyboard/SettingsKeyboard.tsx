import { usePreferences } from "../../../../app/preferences/PreferencesProvider";
import { Switch } from "../../../../design-system/components";
import { SettingsField } from "../SettingsField";
import { SettingsNavigationRow } from "../SettingsNavigationRow";
import { SettingsSection } from "../SettingsSection";

interface SettingsKeyboardProps {
  onOpenShortcuts: () => void;
}

export function SettingsKeyboard({ onOpenShortcuts }: SettingsKeyboardProps) {
  const { preferences, update } = usePreferences();

  return (
    <SettingsSection title="Keyboard">
      <SettingsField label="Vim mode">
        <Switch
          aria-label="Vim mode"
          checked={preferences.vimEnabled}
          onCheckedChange={(vimEnabled) => update({ vimEnabled })}
        />
      </SettingsField>
      <SettingsNavigationRow label="Keyboard shortcuts" onSelect={onOpenShortcuts} />
    </SettingsSection>
  );
}
