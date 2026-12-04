import { useState } from "react";
import { Select } from "../components";

type Appearance = "system" | "light" | "dark";

export function AppearanceSelect() {
  const [appearance, setAppearance] = useState<Appearance>(
    (document.documentElement.dataset.theme as Appearance | undefined) ?? "system",
  );

  function changeAppearance(value: string) {
    if (value === "system" || value === "light" || value === "dark") {
      document.documentElement.dataset.theme = value;
      setAppearance(value);
    }
  }

  return (
    <label className="grid gap-1 text-xs text-secondary">
      <span>Appearance</span>
      <Select
        aria-label="Appearance"
        value={appearance}
        onChange={(event) => changeAppearance(event.currentTarget.value)}
      >
        <option value="system">System</option>
        <option value="light">Light</option>
        <option value="dark">Dark</option>
      </Select>
    </label>
  );
}
