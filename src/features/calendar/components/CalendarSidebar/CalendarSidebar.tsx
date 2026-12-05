import { Plus } from "lucide-react";

import { Button } from "../../../../design-system/components";
import type { CalendarEvent } from "../../../events/event.types";
import { MiniCalendar } from "../MiniCalendar/MiniCalendar";
import { Timeline } from "../Timeline/Timeline";

interface CalendarSidebarProps {
  selectedDate: Date;
  events: readonly CalendarEvent[];
  selectedEventId: string | null;
  createDisabled: boolean;
  vimEnabled: boolean;
  onSelectDate: (date: Date) => void;
  onPreviousMonth: () => void;
  onNextMonth: () => void;
  onCreateEvent: () => void;
  onSelectEvent: (event: CalendarEvent, date: Date, edit?: boolean) => void;
}

export function CalendarSidebar({
  selectedDate,
  events,
  selectedEventId,
  createDisabled,
  vimEnabled,
  onSelectDate,
  onPreviousMonth,
  onNextMonth,
  onCreateEvent,
  onSelectEvent,
}: CalendarSidebarProps) {
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-2">
      <div className="flex min-h-[var(--toolbar-height)] shrink-0 items-center px-3">
        <Button
          variant="accent"
          className="w-full justify-start"
          disabled={createDisabled}
          onClick={onCreateEvent}
        >
          <Plus className="size-icon-md" aria-hidden="true" />
          <span>New event</span>

          {vimEnabled && (
            <kbd aria-hidden="true" className="ml-auto font-mono text-xs font-normal opacity-70">
              a
            </kbd>
          )}
        </Button>
      </div>

      <MiniCalendar
        selectedDate={selectedDate}
        onSelectDate={onSelectDate}
        onPreviousMonth={onPreviousMonth}
        onNextMonth={onNextMonth}
      />

      <Timeline
        selectedDate={selectedDate}
        events={events}
        selectedEventId={selectedEventId}
        onSelectEvent={onSelectEvent}
      />

      <section className="px-4 py-2" aria-label="Calendars">
        <h2 className="m-0 mb-1 text-sm font-medium text-primary">Calendars</h2>

        <p className="m-0 text-xs text-tertiary">No calendars added</p>
      </section>
    </div>
  );
}
