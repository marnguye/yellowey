import { useContext, useMemo } from "react";

import { useVisibleHours } from "../../../../app/preferences/useVisibleHours";
import { Button } from "../../../../design-system/components";
import { useWeekStart } from "../../../../app/preferences/useWeekStart";
import type { CalendarEvent } from "../../../events/event.types";
import type { TimeGridView } from "../../calendar.types";
import { CalendarVisibleHoursContext } from "../../context/calendarVisibleHoursContext";
import { getVisibleDays } from "../../utils/calendarPeriod";
import { countEventsOutsideVisibleHours } from "../../utils/timeGridLayout";

interface TimeGridVisibleHoursProps {
  anchorDate: Date;
  view: TimeGridView;
  events: readonly CalendarEvent[];
}

export function TimeGridVisibleHours({ anchorDate, view, events }: TimeGridVisibleHoursProps) {
  const weekStart = useWeekStart();
  const { expanded, expand, restore } = useContext(CalendarVisibleHoursContext);
  const { configuredFullDay, configuredStartMinute, configuredEndMinute } = useVisibleHours();
  const days = useMemo(
    () => getVisibleDays(anchorDate, view, weekStart),
    [anchorDate, view, weekStart],
  );
  const hiddenCount = useMemo(
    () =>
      countEventsOutsideVisibleHours(days, events, {
        startMinute: configuredStartMinute,
        endMinute: configuredEndMinute,
      }),
    [days, events, configuredEndMinute, configuredStartMinute],
  );

  if (configuredFullDay || (hiddenCount === 0 && !expanded)) {
    return null;
  }

  return (
    <div className="time-grid__visible-hours flex min-h-9 items-center justify-between gap-2 border-t border-border bg-surface px-3 text-xs text-secondary">
      <span role="status" aria-live="polite">
        {expanded
          ? "Showing full day"
          : `${hiddenCount} event${hiddenCount === 1 ? "" : "s"} outside visible hours`}
      </span>
      <Button
        size="compact"
        variant="quiet"
        className="shrink-0"
        onClick={expanded ? restore : expand}
      >
        {expanded ? "Restore hours" : "Show full day"}
      </Button>
    </div>
  );
}
