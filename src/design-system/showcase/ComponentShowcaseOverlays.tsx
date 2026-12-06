import { CircleHelp } from "lucide-react";

import { Dialog, DropdownMenu, IconButton, Tooltip } from "../components";

import { ComponentShowcaseSection } from "./ComponentShowcaseSection";

export function ComponentShowcaseOverlays() {
  return (
    <ComponentShowcaseSection title="Overlays">
      <div className="flex flex-wrap items-center gap-2">
        <DropdownMenu
          label="Actions"
          items={[
            { label: "Open" },
            { label: "Duplicate", separatorBefore: true },
            { label: "Delete", disabled: true },
          ]}
        />

        <Dialog
          trigger="Open dialog"
          title="Example dialog"
          description="A preview of dialog behavior."
        >
          <p className="m-0 text-sm text-secondary">Press Escape to close the dialog.</p>
        </Dialog>

        <Tooltip content="Keyboard shortcuts are available">
          <IconButton aria-label="Keyboard shortcut information" icon={CircleHelp} />
        </Tooltip>
      </div>
    </ComponentShowcaseSection>
  );
}
