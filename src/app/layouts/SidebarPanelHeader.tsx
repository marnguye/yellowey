import { ArrowLeft } from "lucide-react";

import { IconButton } from "../../design-system/components";

interface SidebarPanelHeaderProps {
  title: string;
  backLabel: string;
  onBack: () => void;
}

export function SidebarPanelHeader({ title, backLabel, onBack }: SidebarPanelHeaderProps) {
  return (
    <header className="flex min-h-[var(--toolbar-height)] min-w-0 shrink-0 items-center gap-1.5 px-2">
      <IconButton
        icon={ArrowLeft}
        size="compact"
        aria-label={backLabel}
        title={backLabel}
        onClick={onBack}
      />

      <h2 className="m-0 min-w-0 truncate text-sm font-semibold text-primary">{title}</h2>
    </header>
  );
}
