import { useLayoutEffect, useRef } from "react";
import { useContext } from "react";

import { useTimeFormat } from "../../../../app/preferences/useTimeFormat";
import { formatClockMinute } from "../../../../shared/formatters";
import type { TimeFormat } from "../../../../shared/formatters";
import { DRAFT_TITLE } from "../../utils/calendarSelection";
import type { CalendarSelectionSegment } from "../../utils/calendarSelection";
import { clipGridInterval, getGridIntervalStyle } from "../../utils/timeGridGeometry";
import type { TimeGridRange } from "../../utils/timeGridGeometry";
import { CalendarDraftTitle } from "../CalendarDraft/CalendarDraftTitle";
import { EventEditorContext } from "../../../events/components/EventOverlay/eventEditorContext";
import { useCalendarColorStyle } from "../../../calendars/calendarColorContext";

interface TimeGridSelectionPreviewProps {
  date: string;
  segment: CalendarSelectionSegment;
  editing: boolean;
  range: TimeGridRange;
}

function getLabel(
  { minute, endMinute, first, last }: CalendarSelectionSegment,
  format: TimeFormat,
): string {
  if (first && last) {
    return `${formatClockMinute(minute, format)} – ${formatClockMinute(endMinute, format)}`;
  }

  if (first) {
    return `${formatClockMinute(minute, format)} –`;
  }

  return last ? `– ${formatClockMinute(endMinute, format)}` : "";
}

export function TimeGridSelectionPreview({
  date,
  segment,
  editing,
  range,
}: TimeGridSelectionPreviewProps) {
  const timeFormat = useTimeFormat();
  const editor = useContext(EventEditorContext);
  const calendarColorStyle = useCalendarColorStyle(editor?.values?.calendarId);
  const ref = useRef<HTMLDivElement>(null);

  const interval = clipGridInterval(segment.minute, segment.endMinute, range);
  const style = getGridIntervalStyle(segment.minute, segment.endMinute, range);

  const scrollAnchor = editing && segment.first && style !== null;

  useLayoutEffect(() => {
    if (scrollAnchor && ref.current?.closest("[data-pager-current]")) {
      ref.current.scrollIntoView?.({ block: "nearest", inline: "nearest" });
    }
  }, [scrollAnchor]);

  if (!interval || !style) {
    return null;
  }

  return (
    <div
      ref={ref}
      className="time-grid__selection"
      data-event-draft={editing || undefined}
      data-date={date}
      data-first={segment.first && !interval.clippedStart}
      data-last={segment.last && !interval.clippedEnd}
      aria-hidden="true"
      style={{ ...style, ...calendarColorStyle }}
    >
      {segment.first && (
        <span className="truncate font-semibold">
          {editing ? <CalendarDraftTitle /> : DRAFT_TITLE}
        </span>
      )}

      <span className="truncate tabular-nums">{getLabel(segment, timeFormat)}</span>
    </div>
  );
}
