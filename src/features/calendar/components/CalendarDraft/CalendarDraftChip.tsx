import { useContext } from "react";
import "./CalendarDraft.css";
import { EventEditorContext } from "../../../events/components/EventOverlay/eventEditorContext";
import { useCalendarColorStyle } from "../../../calendars/calendarColorContext";
import { getAllDaySegment, DRAFT_TITLE } from "../../utils/calendarSelection";
import type { AllDayCalendarSelection } from "../../utils/calendarSelection";
import { CalendarDraftTitle } from "./CalendarDraftTitle";

interface CalendarDraftChipProps {
  selection: AllDayCalendarSelection;
  date: string;
  editing: boolean;
  rowStart?: boolean;
}

export function CalendarDraftChip({
  selection,
  date,
  editing,
  rowStart = false,
}: CalendarDraftChipProps) {
  const editor = useContext(EventEditorContext);
  const calendarColorStyle = useCalendarColorStyle(editor?.values?.calendarId);
  const segment = getAllDaySegment(selection, date);

  if (!segment) {
    return null;
  }

  return (
    <div
      className="calendar-draft-chip"
      data-event-draft={editing || undefined}
      data-date={date}
      data-first={segment.first}
      data-last={segment.last}
      aria-hidden="true"
      style={calendarColorStyle}
    >
      {(segment.first || rowStart) && (
        <span className="truncate font-semibold">
          {editing ? <CalendarDraftTitle /> : DRAFT_TITLE}
        </span>
      )}
    </div>
  );
}
