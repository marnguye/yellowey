import { SettingsSection } from "../SettingsSection";
import { SettingsField } from "../SettingsField";
import { SettingsAppearanceSelect } from "./SettingsAppearanceSelect";

export function SettingsAppearance() {
  return (
    <SettingsSection title="Appearance">
      <SettingsField label="Theme">
        <SettingsAppearanceSelect size="compact" />
      </SettingsField>
    </SettingsSection>
  );
}
