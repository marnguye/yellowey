import type { EventAnchorPoint } from "../eventOverlay.types";

export const EVENT_POPOVER_LAYOUT = {
  width: 352,
  estimatedHeight: 320,
  offset: 8,
  collisionPadding: 12,
} as const;

export interface EventPopoverPlacement {
  side: "right" | "left";
  align: "start" | "end";
  alignOffset: number;
}

interface ViewportSize {
  width: number;
  height: number;
}

export function getEventPopoverPlacement(
  point: EventAnchorPoint,
  viewport: ViewportSize,
): EventPopoverPlacement {
  const { width, estimatedHeight, offset, collisionPadding } = EVENT_POPOVER_LAYOUT;

  const left = point.x - collisionPadding - offset;
  const right = viewport.width - point.x - collisionPadding - offset;

  const above = point.y - collisionPadding - offset;
  const below = viewport.height - point.y - collisionPadding - offset;

  const side = right >= width || right >= left ? "right" : "left";

  const align = below >= estimatedHeight || below >= above ? "start" : "end";

  return {
    side,
    align,
    alignOffset: align === "start" ? offset : -offset,
  };
}
