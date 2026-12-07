import { usePreferences } from "../../../../app/preferences/PreferencesProvider";
import { Select, Switch } from "../../../../design-system/components";
import type { SelectItem } from "../../../../design-system/components/Select/Select";
import { formatClockMinute } from "../../../../shared/formatters";
import type { TimeFormat } from "../../../../app/preferences/preferences";

import { SettingsField } from "../SettingsField";
import { SettingsSection } from "../SettingsSection";

function getHourOptions(min: number, max: number, timeFormat: TimeFormat): SelectItem<string>[] {
  return Array.from({ length: max - min + 1 }, (_, index) => {
    const hour = min + index;

    return {
      value: String(hour),
      label:
        hour === 24
          ? timeFormat === "24h"
            ? "24:00"
            : "12:00 AM (+1)"
          : formatClockMinute(hour * 60, timeFormat),
    };
  });
}

export function SettingsCalendarVisibleHours() {
  const { preferences, update } = usePreferences();
  const { visibleHours, timeFormat } = preferences;

  const startOptions = getHourOptions(0, visibleHours.endHour - 1, timeFormat);

  const endOptions = getHourOptions(visibleHours.startHour + 1, 24, timeFormat);

  return (
    <SettingsSection title="Visible hours">
      <SettingsField label="Show full day">
        <Switch
          aria-label="Show full day"
          checked={visibleHours.fullDay}
          onCheckedChange={(fullDay) =>
            update({
              visibleHours: {
                ...visibleHours,
                fullDay,
              },
            })
          }
        />
      </SettingsField>

      {!visibleHours.fullDay && (
        <>
          <SettingsField label="From">
            <Select
              label="Visible hours from"
              size="compact"
              value={String(visibleHours.startHour)}
              options={startOptions}
              onChange={(value) =>
                update({
                  visibleHours: {
                    ...visibleHours,
                    startHour: Number(value),
                  },
                })
              }
            />
          </SettingsField>

          <SettingsField label="Until">
            <Select
              label="Visible hours until"
              size="compact"
              value={String(visibleHours.endHour)}
              options={endOptions}
              onChange={(value) =>
                update({
                  visibleHours: {
                    ...visibleHours,
                    endHour: Number(value),
                  },
                })
              }
            />
          </SettingsField>
        </>
      )}
    </SettingsSection>
  );
}
