export interface EventDraft {
  date: Date;
  endDate: Date;
  startTime: string;
  endTime: string;
  allDay?: boolean;
}

export interface EventAnchor {
  source: "calendar" | "timeline";
  date: string;
}

export type EventOverlayState =
  | { mode: "closed" }
  | { mode: "create"; draft: EventDraft; anchorDate?: string }
  | { mode: "details"; eventId: string; anchor: EventAnchor; deleteConfirmation?: boolean }
  | { mode: "edit"; eventId: string; anchor: EventAnchor };

export type OpenEventOverlayState = Exclude<EventOverlayState, { mode: "closed" }>;
