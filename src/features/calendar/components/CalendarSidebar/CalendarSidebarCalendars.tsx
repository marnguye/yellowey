import { useMemo } from "react";

import type { Calendar } from "../../../calendars/calendar.types";
import { groupCalendars } from "../../../calendars/groupCalendars";
import { CalendarSidebarCalendarGroup } from "./CalendarSidebarCalendarGroup";

interface CalendarSidebarCalendarsProps {
  calendars: readonly Calendar[];
  error: string | null;
  loading: boolean;
  collapsedGroups: readonly string[];
  onToggleGroup: (id: string) => void;
  onToggleCalendar: (id: string, visible: boolean) => void;
  onEditCalendar: (calendar: Calendar) => void;
  onDeleteCalendar: (calendar: Calendar) => void;
  onSetDefault: (calendar: Calendar) => void;
}

export function CalendarSidebarCalendars({
  calendars,
  error,
  loading,
  collapsedGroups,
  onToggleGroup,
  onToggleCalendar,
  onEditCalendar,
  onDeleteCalendar,
  onSetDefault,
}: CalendarSidebarCalendarsProps) {
  const groups = useMemo(() => groupCalendars(calendars), [calendars]);

  return (
    <div className="grid gap-2 px-1 pb-3 pt-1">
      {error && (
        <p className="m-0 text-xs text-danger" role="alert">
          {error}
        </p>
      )}

      {!error && loading && (
        <p className="m-0 text-xs text-secondary" role="status">
          Loading calendars…
        </p>
      )}

      {!error && !loading && groups.length === 0 && (
        <p className="m-0 text-xs text-secondary" role="status">
          No calendars available.
        </p>
      )}

      {groups.map((group) => (
        <CalendarSidebarCalendarGroup
          key={group.id}
          group={group}
          expanded={!collapsedGroups.includes(group.id)}
          onToggle={() => onToggleGroup(group.id)}
          onToggleCalendar={onToggleCalendar}
          onEditCalendar={onEditCalendar}
          onDeleteCalendar={onDeleteCalendar}
          onSetDefault={onSetDefault}
        />
      ))}
    </div>
  );
}
