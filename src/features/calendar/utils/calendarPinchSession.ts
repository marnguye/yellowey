import type { CalendarGesturePoint } from "./calendarZoomGeometry";
import type { CalendarZoomMode } from "./calendarZoomConfig";
import { applyTimeGridZoom, getTimeGridZoomTarget, readTimeGridZoom } from "./timeGridZoom";

interface PinchSessionOptions {
  root: HTMLElement;
  mode: CalendarZoomMode;
  onSemanticZoom: (direction: -1 | 1, point: CalendarGesturePoint) => void;
  onScaleChange: (scale: number, preferredScale: number) => void;
}

export function createCalendarPinchSession({
  root,
  mode,
  onSemanticZoom,
  onScaleChange,
}: PinchSessionOptions) {
  const target = mode === "time-grid" ? getTimeGridZoomTarget(root) : null;

  const startScale = target ? readTimeGridZoom(target.grid) : 1;

  let transitioned = false;
  let frame: number | null = null;
  let pending: {
    ratio: number;
    point: CalendarGesturePoint;
  } | null = null;

  function apply() {
    frame = null;

    const change = pending;
    pending = null;

    if (!change || !target || !target.grid.isConnected) return;

    const preferredScale = startScale * change.ratio;
    const scale = applyTimeGridZoom(target, preferredScale, change.point.y);

    onScaleChange(scale, preferredScale);
  }

  function update(ratio: number, point: CalendarGesturePoint) {
    if (!Number.isFinite(ratio) || ratio <= 0) return;

    if (mode === "semantic") {
      if (transitioned) return;

      if (ratio >= 1.18 || ratio <= 0.82) {
        transitioned = true;
        onSemanticZoom(ratio > 1 ? 1 : -1, point);
      }

      return;
    }

    if (!target) return;

    pending = { ratio, point };

    if (frame === null) {
      frame = requestAnimationFrame(apply);
    }
  }

  function finish() {
    if (frame !== null) cancelAnimationFrame(frame);
    frame = null;

    if (pending) apply();
  }

  function cancel() {
    if (frame !== null) cancelAnimationFrame(frame);

    frame = null;
    pending = null;
  }

  return { update, finish, cancel };
}
