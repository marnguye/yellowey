import { ChevronRight } from "lucide-react";

import { usePreferences } from "../../app/preferences/PreferencesProvider";
import { SidebarPanelHeader } from "../../app/layouts/SidebarPanelHeader";
import { Select, Switch } from "../../design-system/components";

import { AppearanceSelect } from "./AppearanceSelect";
import { SettingsAbout } from "./SettingsAbout";
import { SettingsField } from "./SettingsField";
import { SettingsSection } from "./SettingsSection";
import { SettingsVisibleHours } from "./SettingsVisibleHours";
import { SettingsUpdates } from "./SettingsUpdates";

import {
  DURATION_OPTIONS,
  DATE_FORMAT_OPTIONS,
  FIRST_DAY_OPTIONS,
  STARTUP_VIEW_OPTIONS,
  TIME_FORMAT_OPTIONS,
  parseDuration,
  parseStartupView,
} from "./settingsOptions";

import "./SettingsPanel.css";

interface SettingsPanelProps {
  onBack: () => void;
  onOpenShortcuts: () => void;
  onOpenChangelog: () => void;
}

export function SettingsPanel({ onBack, onOpenShortcuts, onOpenChangelog }: SettingsPanelProps) {
  const { preferences, update } = usePreferences();

  return (
    <section className="flex min-h-0 min-w-0 flex-1 flex-col" aria-label="Settings">
      <SidebarPanelHeader title="Settings" backLabel="Back to calendar" onBack={onBack} />

      <div className="settings-panel__body">
        <SettingsSection title="Appearance">
          <SettingsField label="Theme">
            <AppearanceSelect size="compact" />
          </SettingsField>
        </SettingsSection>

        <SettingsSection title="Calendar">
          <SettingsField label="Startup view">
            <Select
              label="Startup view"
              size="compact"
              value={String(preferences.startupView)}
              options={STARTUP_VIEW_OPTIONS}
              onChange={(value) =>
                update({
                  startupView: parseStartupView(value),
                })
              }
            />
          </SettingsField>

          <SettingsField label="Week starts on">
            <Select
              label="First day of week"
              size="compact"
              value={preferences.firstDayOfWeek}
              options={FIRST_DAY_OPTIONS}
              onChange={(firstDayOfWeek) => update({ firstDayOfWeek })}
            />
          </SettingsField>

          <SettingsField label="Date format">
            <Select
              label="Date format"
              size="compact"
              value={preferences.dateFormat}
              options={DATE_FORMAT_OPTIONS}
              onChange={(dateFormat) => update({ dateFormat })}
            />
          </SettingsField>

          <SettingsField label="Time format">
            <Select
              label="Time format"
              size="compact"
              value={preferences.timeFormat}
              options={TIME_FORMAT_OPTIONS}
              onChange={(timeFormat) => update({ timeFormat })}
            />
          </SettingsField>

          <SettingsField label="Event duration">
            <Select
              label="Default event duration"
              size="compact"
              value={String(preferences.eventDuration)}
              options={DURATION_OPTIONS}
              onChange={(value) =>
                update({
                  eventDuration: parseDuration(value),
                })
              }
            />
          </SettingsField>
        </SettingsSection>

        <SettingsSection title="Visible hours">
          <SettingsVisibleHours />
        </SettingsSection>

        <SettingsSection title="Keyboard">
          <SettingsField label="Vim mode">
            <Switch
              aria-label="Vim mode"
              checked={preferences.vimEnabled}
              onCheckedChange={(vimEnabled) => update({ vimEnabled })}
            />
          </SettingsField>

          <button type="button" className="settings-action" onClick={onOpenShortcuts}>
            <span>Keyboard shortcuts</span>

            <ChevronRight className="size-icon-sm shrink-0 text-secondary" aria-hidden="true" />
          </button>
        </SettingsSection>

        <SettingsUpdates />

        <SettingsSection title="About">
          <SettingsAbout onOpenChangelog={onOpenChangelog} />
        </SettingsSection>
      </div>
    </section>
  );
}
