import { useContext } from "react";

import { getDateKey } from "../../../../shared/calendarDate";
import { EventEditorContext } from "../../../events/components/EventOverlay/eventEditorContext";
import { useCalendarColorStyle } from "../../../calendars/calendarColorContext";
import { getAllDaySegment } from "../../utils/calendarSelection";
import type { AllDayCalendarSelection } from "../../utils/calendarSelection";
import { CalendarDraftTitle } from "../CalendarDraft/CalendarDraftTitle";

import "../CalendarDraft/CalendarDraft.css";

interface MonthViewDraftProps {
  days: readonly Date[];
  selection: AllDayCalendarSelection;
  editing: boolean;
  lane: number;
}

export function MonthViewDraft({ days, selection, editing, lane }: MonthViewDraftProps) {
  const editor = useContext(EventEditorContext);
  const calendarColorStyle = useCalendarColorStyle(editor?.values?.calendarId);

  const segments = days.flatMap((date, index) => {
    const key = getDateKey(date);
    const segment = getAllDaySegment(selection, key);

    return segment ? [{ index, key, ...segment }] : [];
  });

  if (segments.length === 0) {
    return null;
  }

  const first = segments[0];
  const last = segments[segments.length - 1];

  return (
    <div
      className="calendar-draft-chip month-view__draft"
      data-event-draft={editing || undefined}
      data-date={first.key}
      data-end-date={last.key}
      data-first={first.first}
      data-last={last.last}
      aria-hidden="true"
      style={{
        ...calendarColorStyle,
        gridColumn: `${first.index + 2} / ${last.index + 3}`,
        gridRow: lane + 1,
      }}
    >
      {editing && (
        <span className="truncate font-semibold">
          <CalendarDraftTitle />
        </span>
      )}
    </div>
  );
}
