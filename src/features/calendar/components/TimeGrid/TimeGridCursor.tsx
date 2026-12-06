import { useLayoutEffect, useRef } from "react";

import { SNAP_MINUTES } from "../../utils/timeGridConfig";
import { getGridIntervalStyle } from "../../utils/timeGridGeometry";
import type { TimeGridRange } from "../../utils/timeGridGeometry";

interface TimeGridCursorProps {
  minute: number;
  range: TimeGridRange;
}

export function TimeGridCursor({ minute, range }: TimeGridCursorProps) {
  const ref = useRef<HTMLDivElement>(null);
  const style = getGridIntervalStyle(minute, minute + SNAP_MINUTES, range);

  useLayoutEffect(() => {
    if (ref.current?.closest("[data-pager-current]")) {
      ref.current.scrollIntoView?.({ block: "nearest", inline: "nearest" });
    }
  }, [minute, range.startMinute, range.endMinute]);

  if (!style) {
    return null;
  }

  return (
    <div
      ref={ref}
      className="time-grid__cursor"
      data-keyboard-cursor
      aria-hidden="true"
      style={style}
    />
  );
}
