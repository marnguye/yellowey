import type { LucideIcon } from "lucide-react";

interface EventInspectorDetailsTextProps {
  icon: LucideIcon;
  label: string;
  text: string;
}

export function EventInspectorDetailsText({
  icon: Icon,
  label,
  text,
}: EventInspectorDetailsTextProps) {
  return (
    <section className="grid min-w-0 gap-1">
      <h4 className="m-0 flex items-center gap-2 text-sm font-medium">
        <Icon className="size-icon-md text-secondary" aria-hidden="true" />
        {label}
      </h4>

      <p className="m-0 min-w-0 whitespace-pre-wrap break-words pl-6 text-sm">{text}</p>
    </section>
  );
}
