import type { SidebarPanel } from "../../../../app/layouts/useSidebarLayout";
import { SettingsPanel } from "../../../settings/SettingsPanel";
import { CalendarShortcutPanel } from "../CalendarShortcutPanel/CalendarShortcutPanel";

interface CalendarPanelContentProps {
  panel: Exclude<SidebarPanel, "calendar">;
  onBack: () => void;
  onOpenPanel: (panel: Exclude<SidebarPanel, "calendar">) => void;
}

export function CalendarPanelContent({ panel, onBack, onOpenPanel }: CalendarPanelContentProps) {
  return panel === "settings" ? (
    <SettingsPanel onBack={onBack} onOpenShortcuts={() => onOpenPanel("shortcuts")} />
  ) : (
    <CalendarShortcutPanel onBack={onBack} />
  );
}
