export interface EventDraft {
  date: Date;
  endDate: Date;
  startTime: string;
  endTime: string;
}

export type EventInspectorState =
  | { mode: "closed" }
  | { mode: "create"; draft: EventDraft }
  | { mode: "details"; eventId: string; deleteConfirmation?: boolean }
  | { mode: "edit"; eventId: string };
