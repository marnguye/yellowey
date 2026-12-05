import { ListTodo } from "lucide-react";

import { IconButton } from "../../../../design-system/components";
import type { CalendarView } from "../../calendar.types";
import { CalendarToolbarHeading } from "./CalendarToolbarHeading";
import { CalendarToolbarNavigation } from "./CalendarToolbarNavigation";
import { CalendarToolbarViewSelect } from "./CalendarToolbarViewSelect";

interface CalendarToolbarProps {
  selectedDate: Date;
  periodDate: Date;
  view: CalendarView;
  vimEnabled: boolean;
  scheduleOpen: boolean;
  onViewChange: (view: CalendarView) => void;
  onSelectDate: (date: Date) => void;
  onPrevious: () => void;
  onNext: () => void;
  onToday: () => void;
  onToggleSchedule: () => void;
}

export function CalendarToolbar({
  selectedDate,
  periodDate,
  view,
  vimEnabled,
  scheduleOpen,
  onViewChange,
  onSelectDate,
  onPrevious,
  onNext,
  onToday,
  onToggleSchedule,
}: CalendarToolbarProps) {
  return (
    <div className="grid min-w-0 flex-1 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-2 compact:gap-y-1 short:flex min-[769px]:flex">
      <div className="flex min-w-0 min-[769px]:flex-1">
        <CalendarToolbarHeading
          selectedDate={selectedDate}
          periodDate={periodDate}
          view={view}
          onSelectDate={onSelectDate}
        />
      </div>

      <div className="hidden justify-self-end compact:flex short:order-last">
        <IconButton
          icon={ListTodo}
          size="touch"
          aria-label="Schedule"
          aria-pressed={scheduleOpen}
          className="aria-pressed:bg-accent-subtle"
          onClick={onToggleSchedule}
        />
      </div>

      <div className="flex min-w-0 shrink-0 items-center justify-end gap-2 compact:col-span-2 compact:justify-between compact:gap-1">
        <CalendarToolbarNavigation onPrevious={onPrevious} onNext={onNext} onToday={onToday} />

        <CalendarToolbarViewSelect
          view={view}
          vimEnabled={vimEnabled}
          onViewChange={onViewChange}
        />
      </div>
    </div>
  );
}
