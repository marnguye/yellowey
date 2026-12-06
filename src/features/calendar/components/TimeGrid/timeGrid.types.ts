import type { CalendarEvent } from "../../../events/event.types";

export interface TimeGridInteraction {
  dragPreview: CalendarEvent | null;
  draggingEventId: string | null;
  resizeEventId: string | null;
}
