import { ChevronRight } from "lucide-react";

interface SettingsNavigationRowProps {
  label: string;
  onSelect: () => void;
}

export function SettingsNavigationRow({ label, onSelect }: SettingsNavigationRowProps) {
  return (
    <button type="button" className="settings-action" onClick={onSelect}>
      <span>{label}</span>
      <ChevronRight className="size-icon-sm shrink-0 text-secondary" aria-hidden="true" />
    </button>
  );
}
