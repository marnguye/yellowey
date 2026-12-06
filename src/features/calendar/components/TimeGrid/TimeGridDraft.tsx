import { useCalendarDraft } from "../CalendarDraft/calendarDraftContext";
import { getSelectionSegment } from "../../utils/calendarSelection";
import type { CalendarSelection } from "../../utils/calendarSelection";
import { TimeGridSelectionPreview } from "./TimeGridSelectionPreview";

interface TimeGridDraftProps {
  date: string;
  selection: CalendarSelection | null;
}

export function TimeGridDraft({ date, selection }: TimeGridDraftProps) {
  const active = useCalendarDraft(selection);
  const segment = active?.kind === "timed" ? getSelectionSegment(active, date) : null;

  return segment && <TimeGridSelectionPreview date={date} segment={segment} editing={!selection} />;
}
