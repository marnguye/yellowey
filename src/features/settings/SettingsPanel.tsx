import { SidebarPanelHeader } from "../../app/layouts/SidebarPanelHeader";
import { SettingsAppearance } from "./components/SettingsAppearance/SettingsAppearance";
import { SettingsCalendar } from "./components/SettingsCalendar/SettingsCalendar";
import { SettingsCalendarVisibleHours } from "./components/SettingsCalendar/SettingsCalendarVisibleHours";
import { SettingsKeyboard } from "./components/SettingsKeyboard/SettingsKeyboard";
import { SettingsNavigationRow } from "./components/SettingsNavigationRow";
import { SettingsSection } from "./components/SettingsSection";
import { SettingsUpdates } from "./components/SettingsUpdates/SettingsUpdates";
import { SettingsAbout } from "./components/SettingsAbout/SettingsAbout";

import "./SettingsPanel.css";

interface SettingsPanelProps {
  onBack: () => void;
  onOpenShortcuts: () => void;
  onOpenChangelog: () => void;
  onOpenAccounts: () => void;
}

export function SettingsPanel({
  onBack,
  onOpenShortcuts,
  onOpenChangelog,
  onOpenAccounts,
}: SettingsPanelProps) {
  return (
    <section className="flex min-h-0 min-w-0 flex-1 flex-col" aria-label="Settings">
      <SidebarPanelHeader title="Settings" backLabel="Back to calendar" onBack={onBack} />

      <div className="settings-panel__body">
        <SettingsAppearance />
        <SettingsCalendar />
        <SettingsCalendarVisibleHours />
        <SettingsSection title="Accounts">
          <SettingsNavigationRow label="Accounts" onSelect={onOpenAccounts} />
        </SettingsSection>
        <SettingsKeyboard onOpenShortcuts={onOpenShortcuts} />
        <SettingsUpdates />
        <SettingsAbout onOpenChangelog={onOpenChangelog} />
      </div>
    </section>
  );
}
