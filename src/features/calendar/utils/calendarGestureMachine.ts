import { CALENDAR_GESTURE as config } from "./calendarGestureConfig";

export type CalendarGestureDecision = "wait" | "manipulate" | "swipe" | "abandon";

interface GestureMovement {
  pointerType: string;
  armed: boolean;
  manipulable: boolean;
  immediate: boolean;
  dx: number;
  dy: number;
}

export function decideGesture({
  pointerType,
  armed,
  manipulable,
  immediate,
  dx,
  dy,
}: GestureMovement): CalendarGestureDecision {
  const mouse = pointerType === "mouse";

  if (Math.hypot(dx, dy) < (mouse ? config.mouseSlop : config.slop)) {
    return "wait";
  }

  if (manipulable && (mouse || armed || immediate)) {
    return "manipulate";
  }

  if (!mouse && !armed && Math.abs(dx) > Math.abs(dy) * config.axisRatio) {
    return "swipe";
  }

  return "abandon";
}
