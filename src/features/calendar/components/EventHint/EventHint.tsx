import { useEventHint } from "../../context/eventHintsContext";

interface EventHintProps {
  eventId: string;
  date: string;
}

export function EventHint({ eventId, date }: EventHintProps) {
  const label = useEventHint(eventId, date);

  if (!label) {
    return null;
  }

  return (
    <span
      className="pointer-events-none absolute right-0.5 top-0 z-10 inline-flex min-w-4 items-center justify-center rounded-sm bg-accent px-1 font-mono text-[11px] font-semibold leading-[14px] text-accent-foreground"
      aria-hidden="true"
      data-event-hint={label}
    >
      {label}
    </span>
  );
}
