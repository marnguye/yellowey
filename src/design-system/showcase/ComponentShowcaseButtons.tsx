import { CalendarDays, Check, MoreHorizontal } from "lucide-react";

import { Button, IconButton } from "../components";
import { ComponentShowcaseSection } from "./ComponentShowcaseSection";

const rowClass = "flex min-h-control-touch flex-wrap items-center gap-2";

export function ComponentShowcaseButtons() {
  return (
    <ComponentShowcaseSection title="Buttons">
      <div className={rowClass}>
        <Button variant="accent">
          <Check />
          Accent
        </Button>

        <Button>Neutral</Button>

        <Button variant="quiet">Quiet</Button>

        <Button variant="danger">Remove</Button>

        <Button disabled>Disabled</Button>
      </div>

      <div className="grid gap-2">
        <p className="m-0 text-xs text-secondary">Sizes</p>

        <div className={rowClass}>
          <Button size="compact">Compact</Button>
          <Button size="regular">Regular</Button>
          <Button size="touch">Touch</Button>
        </div>
      </div>

      <div className="grid gap-2">
        <p className="m-0 text-xs text-secondary">Icon buttons</p>

        <div className={rowClass}>
          <IconButton aria-label="Open calendar" icon={CalendarDays} />

          <IconButton aria-label="More actions" icon={MoreHorizontal} size="compact" />

          <IconButton aria-label="Disabled calendar action" icon={CalendarDays} disabled />
        </div>
      </div>
    </ComponentShowcaseSection>
  );
}
