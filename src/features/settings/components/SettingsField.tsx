import type { ReactNode } from "react";

interface SettingsFieldProps {
  label: string;
  children: ReactNode;
}

export function SettingsField({ label, children }: SettingsFieldProps) {
  return (
    <div className="settings-field">
      <span className="settings-field__label" aria-hidden="true">
        {label}
      </span>

      <div className="settings-field__control">{children}</div>
    </div>
  );
}
