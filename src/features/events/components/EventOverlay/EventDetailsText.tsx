import type { LucideIcon } from "lucide-react";

import { EventPropertyRow } from "./EventPropertyRow";

interface EventDetailsTextProps {
  icon: LucideIcon;
  label: string;
  text: string;
}

export function EventDetailsText({ icon, label, text }: EventDetailsTextProps) {
  return (
    <EventPropertyRow icon={icon} label={label}>
      <p className="m-0 min-w-0 whitespace-pre-wrap break-words">{text}</p>
    </EventPropertyRow>
  );
}
