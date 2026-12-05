import { X } from "lucide-react";

import { IconButton } from "../../../../design-system/components";

interface EventInspectorHeaderProps {
  title: string;
  closeLabel: string;
  onClose: () => void;
}

export function EventInspectorHeader({ title, closeLabel, onClose }: EventInspectorHeaderProps) {
  return (
    <header className="flex min-h-[var(--toolbar-height)] shrink-0 items-center justify-between gap-2 px-4 compact:min-h-14">
      <h2
        id="event-inspector-title"
        className="m-0 text-lg font-semibold leading-tight tracking-tight"
      >
        {title}
      </h2>

      <IconButton icon={X} aria-label={closeLabel} onClick={onClose} />
    </header>
  );
}
