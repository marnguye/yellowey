import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

interface EventInspectorPropertyRowProps {
  icon: LucideIcon;
  label: string;
  children: ReactNode;
}

export function EventInspectorPropertyRow({
  icon: Icon,
  label,
  children,
}: EventInspectorPropertyRowProps) {
  return (
    <div className="grid min-h-control-regular min-w-0 grid-cols-[16px_3.25rem_minmax(0,1fr)] items-center gap-2 text-sm">
      <Icon className="size-icon-md text-secondary" aria-hidden="true" />
      <span className="text-secondary">{label}</span>
      <div className="flex min-w-0 flex-wrap items-center gap-x-1.5 gap-y-1 break-words">
        {children}
      </div>
    </div>
  );
}
