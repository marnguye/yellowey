import type { SidebarPanel } from "../../../../app/layouts/useSidebarLayout";
import { SettingsPanel } from "../../../settings/SettingsPanel";
import { CalendarShortcutPanel } from "../CalendarShortcutPanel/CalendarShortcutPanel";
import { ChangelogPanel } from "../../../changelog/ChangelogPanel";

interface CalendarPanelContentProps {
  panel: Exclude<SidebarPanel, "calendar">;
  onBack: () => void;
  onOpenPanel: (panel: Exclude<SidebarPanel, "calendar">) => void;
}

export function CalendarPanelContent({ panel, onBack, onOpenPanel }: CalendarPanelContentProps) {
  if (panel === "changelog") return <ChangelogPanel onBack={() => onOpenPanel("settings")} />;
  return panel === "settings" ? (
    <SettingsPanel
      onBack={onBack}
      onOpenShortcuts={() => onOpenPanel("shortcuts")}
      onOpenChangelog={() => onOpenPanel("changelog")}
    />
  ) : (
    <CalendarShortcutPanel onBack={onBack} />
  );
}
