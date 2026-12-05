import { Plus } from "lucide-react";

export function CalendarCreateButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      className="absolute bottom-4 right-4 z-10 grid size-14 cursor-pointer place-items-center rounded-round border-0 bg-accent text-accent-foreground shadow-md active:brightness-90"
      aria-label="New event"
      onClick={onClick}
    >
      <Plus className="size-icon-lg" aria-hidden="true" />
    </button>
  );
}
