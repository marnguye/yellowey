import { ChevronLeft, ChevronRight } from "lucide-react";

import { Button, IconButton } from "../../../../design-system/components";

import type { CalendarView } from "../../calendar.types";
import { getCalendarPeriodLabel } from "../../utils/calendarPeriod";

interface CalendarToolbarProps {
  selectedDate: Date;
  view: CalendarView;
  onViewChange: (view: CalendarView) => void;
  onPrevious: () => void;
  onNext: () => void;
  onToday: () => void;
}

const VIEWS: readonly {
  value: CalendarView;
  label: string;
  shortcut: string;
}[] = [
  { value: "day", label: "Day", shortcut: "d" },
  { value: "week", label: "Week", shortcut: "w" },
  { value: "month", label: "Month", shortcut: "m" },
];

export function CalendarToolbar({
  selectedDate,
  view,
  onViewChange,
  onPrevious,
  onNext,
  onToday,
}: CalendarToolbarProps) {
  return (
    <div className="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-3 max-[768px]:gap-2">
      <h1
        className="m-0 text-lg font-semibold leading-tight tracking-tight tabular-nums text-primary"
        aria-live="polite"
      >
        {getCalendarPeriodLabel(selectedDate, view)}
      </h1>

      <div className="flex shrink-0 flex-wrap items-center gap-3 max-[768px]:w-full max-[768px]:justify-between max-[768px]:gap-2 max-[480px]:flex-col max-[480px]:items-start">
        <div className="flex items-center gap-1" role="group" aria-label="Calendar navigation">
          <IconButton icon={ChevronLeft} aria-label="Previous period" onClick={onPrevious} />

          <Button variant="neutral" size="compact" onClick={onToday}>
            Today
          </Button>

          <IconButton icon={ChevronRight} aria-label="Next period" onClick={onNext} />
        </div>

        <div
          className="inline-flex items-center gap-0.5 rounded-control border border-border bg-surface-muted p-[3px] max-[480px]:w-full"
          role="group"
          aria-label="Calendar view"
        >
          {VIEWS.map((item) => (
            <button
              key={item.value}
              type="button"
              className="min-h-[26px] rounded-sm border border-transparent bg-transparent px-3 text-xs font-medium whitespace-nowrap text-secondary cursor-pointer hover:text-primary aria-pressed:border-border aria-pressed:bg-background aria-pressed:text-primary pointer-coarse:min-h-control-touch max-[768px]:px-2 max-[480px]:flex-1"
              aria-pressed={view === item.value}
              title={`${item.label} (${item.shortcut})`}
              onClick={() => onViewChange(item.value)}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
