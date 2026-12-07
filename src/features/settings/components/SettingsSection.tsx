import { useId } from "react";
import type { ReactNode } from "react";

interface SettingsSectionProps {
  title: string;
  children: ReactNode;
}

export function SettingsSection({ title, children }: SettingsSectionProps) {
  const id = useId();

  return (
    <section className="settings-section" aria-labelledby={id}>
      <h3 id={id} className="settings-section__heading">
        {title}
      </h3>

      <div className="settings-section__content">{children}</div>
    </section>
  );
}
