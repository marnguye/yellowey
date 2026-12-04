import { Plus } from "lucide-react";

import { Button } from "../../../../design-system/components";
import type { CalendarEvent } from "../../../events/event.types";

import { MiniCalendar } from "../MiniCalendar/MiniCalendar";
import { Timeline } from "../Timeline/Timeline";

interface CalendarSidebarProps {
  selectedDate: Date;
  events: readonly CalendarEvent[];
  vimEnabled: boolean;
  onSelectDate: (date: Date) => void;
  onPreviousMonth: () => void;
  onNextMonth: () => void;
  onCreateEvent: () => void;
}

export function CalendarSidebar({
  selectedDate,
  events,
  vimEnabled,
  onSelectDate,
  onPreviousMonth,
  onNextMonth,
  onCreateEvent,
}: CalendarSidebarProps) {
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex min-h-[var(--toolbar-height)] items-center px-4">
        <span className="text-base font-semibold tracking-tight">Yellowey</span>
      </div>

      <div className="px-3 pb-2">
        <Button variant="accent" className="w-full justify-start" onClick={onCreateEvent}>
          <Plus aria-hidden="true" />
          <span>New event</span>

          {vimEnabled && <kbd className="ml-auto font-mono text-xs opacity-70">a</kbd>}
        </Button>
      </div>

      <MiniCalendar
        selectedDate={selectedDate}
        onSelectDate={onSelectDate}
        onPreviousMonth={onPreviousMonth}
        onNextMonth={onNextMonth}
      />

      <Timeline selectedDate={selectedDate} events={events} />

      <section className="mx-3 border-t border-border px-1 py-4" aria-label="Calendars">
        <h2 className="mb-2 text-xs font-medium text-secondary">Calendars</h2>

        <p className="m-0 text-xs text-tertiary">No calendars added</p>
      </section>
    </div>
  );
}
