import { usePreferences } from "../../../../app/preferences/PreferencesProvider";
import { Select, Switch } from "../../../../design-system/components";
import { SettingsField } from "../SettingsField";
import { SettingsSection } from "../SettingsSection";
import {
  DATE_FORMAT_OPTIONS,
  DURATION_OPTIONS,
  FIRST_DAY_OPTIONS,
  STARTUP_VIEW_OPTIONS,
  TIME_FORMAT_OPTIONS,
  parseDuration,
  parseStartupView,
} from "../../utils/settingsOptions";
import { SettingsCalendarDefault } from "./SettingsCalendarDefault";

export function SettingsCalendar() {
  const { preferences, update } = usePreferences();

  return (
    <SettingsSection title="Calendar">
      <SettingsCalendarDefault />
      <SettingsField label="Startup view">
        <Select
          label="Startup view"
          size="compact"
          value={String(preferences.startupView)}
          options={STARTUP_VIEW_OPTIONS}
          onChange={(value) => update({ startupView: parseStartupView(value) })}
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
      <SettingsField label="Pinch gesture">
        <Select
          label="Pinch gesture"
          size="compact"
          value={preferences.calendarZoomMode}
          options={[
            { value: "time-grid", label: "Time grid zoom" },
            { value: "semantic", label: "Switch calendar views" },
          ]}
          onChange={(calendarZoomMode) => update({ calendarZoomMode })}
        />
      </SettingsField>
      <p className="text-xs text-secondary">Choose how pinching changes the calendar.</p>
      <SettingsField label="Snap to period">
        <Switch
          aria-label="Snap to period"
          checked={preferences.calendarScrollSnap}
          onCheckedChange={(calendarScrollSnap) => update({ calendarScrollSnap })}
        />
      </SettingsField>
      <p className="text-xs text-secondary">Align the calendar to a full period after scrolling.</p>
      <SettingsField label="Week numbers">
        <Switch
          aria-label="Show ISO week numbers"
          checked={preferences.showWeekNumbers}
          onCheckedChange={(showWeekNumbers) => update({ showWeekNumbers })}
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
          onChange={(value) => update({ eventDuration: parseDuration(value) })}
        />
      </SettingsField>
    </SettingsSection>
  );
}
