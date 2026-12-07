import { CalendarDays, Keyboard, Settings } from "lucide-react";
import type { LucideIcon } from "lucide-react";

import { IconButton } from "../../../../design-system/components";
import type { SidebarPanel } from "../../../../app/layouts/useSidebarLayout";

interface CalendarSidebarFooterProps {
  panel: SidebarPanel;
  settingsShortcut: string;
  disabled?: boolean;
  onChange: (panel: SidebarPanel) => void;
}

export function CalendarSidebarFooter({
  panel,
  settingsShortcut,
  disabled,
  onChange,
}: CalendarSidebarFooterProps) {
  const items: readonly { panel: SidebarPanel; label: string; title: string; icon: LucideIcon }[] =
    [
      { panel: "calendar", label: "Calendar", title: "Calendar", icon: CalendarDays },
      {
        panel: "shortcuts",
        label: "Keyboard shortcuts",
        title: "Keyboard shortcuts",
        icon: Keyboard,
      },
      {
        panel: "settings",
        label: "Settings",
        title: `Settings (${settingsShortcut})`,
        icon: Settings,
      },
    ];

  return (
    <nav
      className="flex shrink-0 items-center gap-1 border-t border-border px-2 py-1"
      aria-label="Sidebar navigation"
    >
      {items.map((item) => (
        <IconButton
          key={item.panel}
          icon={item.icon}
          size="compact"
          aria-label={item.label}
          title={item.title}
          aria-current={
            panel === item.panel || (panel === "changelog" && item.panel === "settings")
              ? "page"
              : undefined
          }
          className={`aria-[current=page]:bg-accent-subtle aria-[current=page]:text-primary ${
            item.panel === "settings" ? "ml-auto" : ""
          }`}
          disabled={disabled}
          onClick={() => onChange(item.panel)}
        />
      ))}
    </nav>
  );
}
