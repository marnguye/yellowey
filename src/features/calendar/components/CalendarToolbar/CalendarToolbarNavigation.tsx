import { ChevronLeft, ChevronRight } from "lucide-react";

import { Button, IconButton } from "../../../../design-system/components";

interface CalendarToolbarNavigationProps {
  onPrevious: () => void;
  onNext: () => void;
  onToday: () => void;
}

const STEP_CLASS = "compact:min-h-control-touch compact:min-w-control-touch";

export function CalendarToolbarNavigation({
  onPrevious,
  onNext,
  onToday,
}: CalendarToolbarNavigationProps) {
  return (
    <div className="flex shrink-0 items-center" role="group" aria-label="Calendar navigation">
      <IconButton
        icon={ChevronLeft}
        size="compact"
        aria-label="Previous period"
        className={STEP_CLASS}
        onClick={onPrevious}
      />

      <Button size="compact" className="compact:min-h-control-touch" onClick={onToday}>
        Today
      </Button>

      <IconButton
        icon={ChevronRight}
        size="compact"
        aria-label="Next period"
        className={STEP_CLASS}
        onClick={onNext}
      />
    </div>
  );
}
