import { useLayoutEffect, useRef } from "react";

import { formatMinute } from "../../../../shared/formatters";
import { DRAFT_TITLE } from "../../utils/calendarSelection";
import type { CalendarSelectionSegment } from "../../utils/calendarSelection";
import { getGridPercent } from "../../utils/timeGridGeometry";
import { CalendarDraftTitle } from "../CalendarDraft/CalendarDraftTitle";

interface TimeGridSelectionPreviewProps {
  date: string;
  segment: CalendarSelectionSegment;
  editing: boolean;
}

function getLabel({ minute, endMinute, first, last }: CalendarSelectionSegment): string {
  if (first && last) {
    return `${formatMinute(minute)} – ${formatMinute(endMinute)}`;
  }

  if (first) {
    return `${formatMinute(minute)} –`;
  }

  return last ? `– ${formatMinute(endMinute)}` : "";
}

export function TimeGridSelectionPreview({
  date,
  segment,
  editing,
}: TimeGridSelectionPreviewProps) {
  const ref = useRef<HTMLDivElement>(null);
  const scrollAnchor = editing && segment.first;

  useLayoutEffect(() => {
    if (scrollAnchor && ref.current?.closest("[data-pager-current]")) {
      ref.current.scrollIntoView?.({ block: "nearest", inline: "nearest" });
    }
  }, [scrollAnchor]);

  return (
    <div
      ref={ref}
      className="time-grid__selection"
      data-event-draft={editing || undefined}
      data-date={date}
      data-first={segment.first}
      data-last={segment.last}
      aria-hidden="true"
      style={{
        top: getGridPercent(segment.minute),
        height: getGridPercent(segment.endMinute - segment.minute),
      }}
    >
      {segment.first && (
        <span className="truncate font-semibold">
          {editing ? <CalendarDraftTitle /> : DRAFT_TITLE}
        </span>
      )}
      <span className="truncate tabular-nums">{getLabel(segment)}</span>
    </div>
  );
}
