import { createContext, useContext } from "react";

export interface EventHintsContextValue {
  active: boolean;
  prefix: string;
  labels: ReadonlyMap<string, string>;
}

export const EventHintsContext = createContext<EventHintsContextValue | null>(null);

export function getEventHintKey(eventId: string, date: string): string {
  return `${eventId}:${date}`;
}

export function useEventHint(eventId: string, date: string): string | null {
  const context = useContext(EventHintsContext);

  if (!context?.active) {
    return null;
  }

  const label = context.labels.get(getEventHintKey(eventId, date));

  return label?.startsWith(context.prefix) ? label : null;
}
