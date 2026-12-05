import { useState } from "react";

import { Select } from "../components";

const OPTIONS = [
  { value: "system", label: "System" },
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
] as const;

type Appearance = (typeof OPTIONS)[number]["value"];

export function AppearanceSelect() {
  const [appearance, setAppearance] = useState<Appearance>(
    OPTIONS.find(({ value }) => value === document.documentElement.dataset.theme)?.value ??
      "system",
  );

  function changeAppearance(value: Appearance) {
    document.documentElement.dataset.theme = value;
    setAppearance(value);
  }

  return (
    <div className="grid gap-1 text-xs text-secondary">
      <span>Appearance</span>
      <Select label="Appearance" value={appearance} options={OPTIONS} onChange={changeAppearance} />
    </div>
  );
}
