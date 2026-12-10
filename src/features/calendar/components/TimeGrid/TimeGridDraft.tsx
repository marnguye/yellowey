import { useCalendarDraft } from "../CalendarDraft/calendarDraftContext";
import { getSelectionSegment } from "../../utils/calendarSelection";
import type { CalendarSelection } from "../../utils/calendarSelection";
import type { TimeGridRange } from "../../utils/timeGridGeometry";
import { TimeGridSelectionPreview } from "./TimeGridSelectionPreview";

interface TimeGridDraftProps {
  date: string;
  selection: CalendarSelection | null;
  range: TimeGridRange;
}

export function TimeGridDraft({ date, selection, range }: TimeGridDraftProps) {
  const active = useCalendarDraft(selection);
  const segment = active?.kind === "timed" ? getSelectionSegment(active, date) : null;

  return (
    segment && (
      <TimeGridSelectionPreview
        date={date}
        segment={segment}
        selection={active?.kind === "timed" ? active : null}
        editing={!selection}
        range={range}
      />
    )
  );
}
