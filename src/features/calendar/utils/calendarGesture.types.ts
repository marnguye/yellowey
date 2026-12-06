export interface CalendarPointerPosition {
  x: number;
  y: number;
}

export type CalendarManipulationKind = "move" | "resize-start" | "resize-end" | "create";

export interface CalendarDragSession {
  kind: CalendarManipulationKind;
  eventId: string;
  sourceDate: string;
  origin: CalendarPointerPosition;
  position: CalendarPointerPosition;
}

export type CalendarDragPhase = "start" | "move" | "end" | "cancel";

export type CalendarDragHandler = (phase: CalendarDragPhase, session: CalendarDragSession) => void;

export type CalendarGesturePhase = "pending" | "armed" | "swiping" | "manipulating";
