import { useLayoutEffect, useRef } from "react";

import { SNAP_MINUTES } from "../../utils/timeGridConfig";
import { getGridIntervalStyle } from "../../utils/timeGridGeometry";
import type { TimeGridRange } from "../../utils/timeGridGeometry";
import { useTimeFormat } from "../../../../app/preferences/useTimeFormat";
import { formatClockMinute } from "../../../../shared/formatters";

interface TimeGridCursorProps {
  minute: number;
  range: TimeGridRange;
  visible: boolean;
}

export function TimeGridCursor({ minute, range, visible }: TimeGridCursorProps) {
  const ref = useRef<HTMLDivElement>(null);
  const timeFormat = useTimeFormat();
  const style = getGridIntervalStyle(minute, minute + SNAP_MINUTES, range);

  useLayoutEffect(() => {
    if (ref.current?.closest('[data-pager-visible="true"], [data-pager-current]')) {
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
      data-visible={visible}
      aria-hidden="true"
      style={style}
    >
      <span className="time-grid__cursor-label">{formatClockMinute(minute, timeFormat)}</span>
    </div>
  );
}
