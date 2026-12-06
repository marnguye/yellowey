import { useState } from "react";

import { ComponentShowcaseSection } from "./ComponentShowcaseSection";
import { Checkbox, Select, Switch } from "../components";

const DENSITIES = [
  { value: "compact", label: "Compact", shortcut: "c" },
  { value: "comfortable", label: "Comfortable" },
] as const;

type Density = (typeof DENSITIES)[number]["value"];

export function ComponentShowcaseSelection() {
  const [density, setDensity] = useState<Density>("comfortable");

  return (
    <ComponentShowcaseSection title="Selection">
      <div className="grid gap-2">
        <p className="m-0 text-xs text-secondary">Select</p>

        <Select label="Display density" value={density} options={DENSITIES} onChange={setDensity} />

        <div className="flex flex-wrap items-center gap-2">
          <Select
            label="Disabled select"
            size="compact"
            value=""
            placeholder="Disabled"
            options={DENSITIES}
            onChange={() => undefined}
            disabled
          />

          <Select
            label="Invalid select"
            value=""
            placeholder="Invalid"
            options={DENSITIES}
            onChange={() => undefined}
            invalid
          />
        </div>
      </div>

      <div className="grid gap-2">
        <p className="m-0 text-xs text-secondary">Checkbox</p>

        <label className="flex min-h-control-regular items-center gap-2 text-sm">
          <Checkbox aria-label="Show weekends" defaultChecked />
          Show weekends
        </label>

        <label className="flex min-h-control-regular items-center gap-2 text-sm text-secondary">
          <Checkbox aria-label="Disabled checkbox" disabled />
          Disabled
        </label>
      </div>

      <div className="grid gap-2">
        <p className="m-0 text-xs text-secondary">Switch</p>

        <label className="flex min-h-control-regular items-center justify-between gap-3 text-sm">
          Use 24-hour time
          <Switch aria-label="Use 24-hour time" />
        </label>

        <label className="flex min-h-control-regular items-center justify-between gap-3 text-sm text-secondary">
          Disabled
          <Switch aria-label="Disabled switch" disabled />
        </label>
      </div>
    </ComponentShowcaseSection>
  );
}
