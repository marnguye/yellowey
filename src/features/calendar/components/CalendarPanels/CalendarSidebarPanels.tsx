import type { SidebarLayoutController } from "../../../../app/layouts/useSidebarLayout";
import { CalendarSidebar } from "../CalendarSidebar/CalendarSidebar";
import type { CalendarSidebarProps } from "../CalendarSidebar/CalendarSidebar";
import { CalendarSidebarFooter } from "../CalendarSidebar/CalendarSidebarFooter";
import { CalendarPanelContent } from "./CalendarPanelContent";
import type { ConflictRepository } from "../../../accounts/conflictRepository";

interface CalendarSidebarPanelsProps {
  sidebar: Pick<SidebarLayoutController, "panel" | "openPanel" | "closePanel">;
  calendar: CalendarSidebarProps;
  settingsShortcut: string;
  disabled: boolean;
  conflictRepository?: ConflictRepository;
}

export function CalendarSidebarPanels({
  sidebar,
  calendar,
  settingsShortcut,
  disabled,
  conflictRepository,
}: CalendarSidebarPanelsProps) {
  const { panel, openPanel, closePanel } = sidebar;

  return (
    <>
      {panel === "calendar" ? (
        <CalendarSidebar {...calendar} />
      ) : (
        <CalendarPanelContent
          panel={panel}
          onBack={closePanel}
          onOpenPanel={openPanel}
          conflictRepository={conflictRepository}
        />
      )}

      <CalendarSidebarFooter
        panel={panel}
        settingsShortcut={settingsShortcut}
        disabled={disabled}
        onChange={openPanel}
      />
    </>
  );
}
