import { Download, RefreshCw } from "lucide-react";

import { usePreferences } from "../../../../app/preferences/PreferencesProvider";
import { useUpdates } from "../../../../app/updates/useUpdates";
import { Switch } from "../../../../design-system/components";

import { SettingsField } from "../SettingsField";
import { SettingsSection } from "../SettingsSection";
import { getUpdateStatusLabel } from "../../../../app/updates/updatePresentation";

export function SettingsUpdates() {
  const { preferences, update } = usePreferences();
  const updates = useUpdates();
  const { state } = updates;

  if (!updates.supported) {
    return null;
  }

  const busy =
    state.status === "checking" || state.status === "downloading" || state.status === "installing";

  const canCheck = !busy && state.status !== "ready" && state.status !== "installed";

  return (
    <SettingsSection title="Updates">
      <SettingsField label="Automatic patches">
        <Switch
          aria-label="Automatic patch updates"
          checked={preferences.automaticPatchUpdates}
          onCheckedChange={(automaticPatchUpdates) => update({ automaticPatchUpdates })}
        />
      </SettingsField>

      <p className="m-0 text-xs text-secondary">Download patch updates automatically.</p>

      <SettingsField label="Release channel">
        <span className="text-xs text-secondary">Stable</span>
      </SettingsField>

      <button
        type="button"
        className="settings-action"
        disabled={!canCheck}
        onClick={() => void updates.check()}
      >
        <span>Check for updates</span>

        <RefreshCw
          className={`size-icon-sm shrink-0 text-secondary ${
            state.status === "checking" ? "motion-safe:animate-spin" : ""
          }`}
          aria-hidden="true"
        />
      </button>

      {state.status === "available" && (
        <button type="button" className="settings-action" onClick={() => void updates.download()}>
          <span>Download {state.update.version}</span>

          <Download className="size-icon-sm shrink-0 text-secondary" aria-hidden="true" />
        </button>
      )}

      {state.status === "ready" && (
        <button type="button" className="settings-action" onClick={() => void updates.install()}>
          <span>Install {state.update.version} and restart</span>
          <RefreshCw className="size-icon-sm shrink-0 text-secondary" aria-hidden="true" />
        </button>
      )}

      {state.status !== "idle" && (
        <p
          role="status"
          className={
            state.status === "error" ? "m-0 text-xs text-danger" : "m-0 text-xs text-secondary"
          }
        >
          {getUpdateStatusLabel(state)}
        </p>
      )}
    </SettingsSection>
  );
}
