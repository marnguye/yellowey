import { Select } from "../../../../design-system/components";
import type { CalendarView } from "../../calendar.types";
import { CALENDAR_VIEWS } from "../../utils/calendarViews";

interface CalendarToolbarViewSelectProps {
  view: CalendarView;
  vimEnabled: boolean;
  onViewChange: (view: CalendarView) => void;
}

const OPTIONS = CALENDAR_VIEWS.map(({ value, label, shortcut }) => ({
  value: String(value),
  label,
  shortcut,
}));

export function CalendarToolbarViewSelect({
  view,
  vimEnabled,
  onViewChange,
}: CalendarToolbarViewSelectProps) {
  function handleChange(value: string) {
    const next = CALENDAR_VIEWS.find((item) => String(item.value) === value);

    if (next) {
      onViewChange(next.value);
    }
  }

  return (
    <Select
      label="Calendar view"
      size="compact"
      value={String(view)}
      options={OPTIONS}
      showShortcuts={vimEnabled}
      onChange={handleChange}
    />
  );
}
