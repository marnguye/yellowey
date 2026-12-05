import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import { useState } from "react";
import type { KeyboardEvent } from "react";
import { Check, ChevronDown, ChevronLeft, ChevronRight, ListTodo, Plus } from "lucide-react";

import { Button, DatePicker, IconButton } from "../../../../design-system/components";
import { calendarDateToLocalDate, getDateKey } from "../../utils/calendarDate";

import type { CalendarView } from "../../calendar.types";

import { CALENDAR_VIEWS, getCalendarPeriodLabel } from "../../utils/calendarPeriod";

interface CalendarToolbarProps {
  selectedDate: Date;
  periodDate?: Date;
  view: CalendarView;
  vimEnabled: boolean;
  createDisabled?: boolean;
  scheduleOpen?: boolean;
  onViewChange: (view: CalendarView) => void;
  onSelectDate: (date: Date) => void;
  onPrevious: () => void;
  onNext: () => void;
  onToday: () => void;
  onCreateEvent: () => void;
  onToggleSchedule?: () => void;
}

const KBD_CLASS =
  "rounded-sm bg-surface-muted px-1.5 py-0.5 font-mono text-xs font-normal text-tertiary compact:hidden pointer-coarse:hidden";

export function CalendarToolbar({
  selectedDate,
  periodDate = selectedDate,
  view,
  vimEnabled,
  createDisabled = false,
  scheduleOpen = false,
  onViewChange,
  onSelectDate,
  onPrevious,
  onNext,
  onToday,
  onCreateEvent,
  onToggleSchedule,
}: CalendarToolbarProps) {
  const activeView = CALENDAR_VIEWS.find((item) => item.value === view)!;

  const [viewMenuOpen, setViewMenuOpen] = useState(false);

  function handleViewMenuKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (
      !vimEnabled ||
      event.repeat ||
      event.nativeEvent.isComposing ||
      event.metaKey ||
      event.ctrlKey ||
      event.altKey ||
      event.shiftKey
    ) {
      return;
    }

    const nextView = CALENDAR_VIEWS.find((item) => item.shortcut === event.key);

    if (!nextView) {
      return;
    }

    event.preventDefault();
    event.stopPropagation();

    onViewChange(nextView.value);
    setViewMenuOpen(false);
  }

  const periodLabel = getCalendarPeriodLabel(periodDate, view);

  return (
    <div className="grid min-w-0 flex-1 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 short:flex">
      <h1
        className="m-0 min-w-0 text-lg font-semibold leading-tight tracking-tight tabular-nums text-primary short:flex-1"
        aria-live="polite"
      >
        <DatePicker
          className="!w-auto max-w-full !justify-start !text-lg font-semibold compact:min-h-control-touch"
          label={`${periodLabel}, go to date`}
          displayValue={periodLabel}
          value={getDateKey(selectedDate)}
          onChange={(value) => onSelectDate(calendarDateToLocalDate(value))}
        />
      </h1>

      <div className="hidden items-center justify-self-end compact:flex short:order-last">
        {onToggleSchedule && (
          <IconButton
            icon={ListTodo}
            size="touch"
            aria-label="Schedule"
            aria-pressed={scheduleOpen}
            className="aria-pressed:bg-accent-subtle"
            onClick={onToggleSchedule}
          />
        )}
        <IconButton
          icon={Plus}
          size="touch"
          aria-label="New event"
          className="!bg-accent !text-accent-foreground"
          disabled={createDisabled}
          onClick={onCreateEvent}
        />
      </div>

      <div className="flex min-w-0 items-center justify-end gap-3 compact:col-span-2 compact:justify-between compact:gap-1 short:shrink-0">
        <div
          className="flex shrink-0 items-center gap-1"
          role="group"
          aria-label="Calendar navigation"
        >
          <IconButton
            icon={ChevronLeft}
            aria-label="Previous period"
            className="compact:min-h-control-touch compact:min-w-control-touch"
            onClick={onPrevious}
          />

          <Button
            variant="neutral"
            size="compact"
            className="compact:min-h-control-touch"
            onClick={onToday}
          >
            Today
          </Button>

          <IconButton
            icon={ChevronRight}
            aria-label="Next period"
            className="compact:min-h-control-touch compact:min-w-control-touch"
            onClick={onNext}
          />
        </div>

        <span className="h-5 w-px shrink-0 bg-border compact:hidden" aria-hidden="true" />

        <DropdownMenu.Root open={viewMenuOpen} onOpenChange={setViewMenuOpen}>
          <DropdownMenu.Trigger
            className="ds-field inline-flex min-h-control-regular shrink-0 cursor-pointer items-center gap-2 px-3 text-sm font-medium compact:min-h-control-touch"
            data-field-variant="inline"
            aria-label="Calendar view"
          >
            <span>{activeView.label}</span>

            {vimEnabled && (
              <kbd aria-hidden="true" className={KBD_CLASS}>
                {activeView.shortcut}
              </kbd>
            )}

            <ChevronDown className="size-icon-sm text-secondary" aria-hidden="true" />
          </DropdownMenu.Trigger>

          <DropdownMenu.Portal>
            <DropdownMenu.Content
              align="end"
              sideOffset={6}
              collisionPadding={12}
              className="z-50 max-h-[var(--radix-dropdown-menu-content-available-height)] min-w-[160px] overflow-y-auto rounded-panel border border-border bg-surface p-1 text-primary shadow-md"
              data-keyboard-ignore
              onKeyDownCapture={handleViewMenuKeyDown}
            >
              <DropdownMenu.RadioGroup
                value={String(view)}
                onValueChange={(value) => {
                  const nextView = CALENDAR_VIEWS.find((item) => String(item.value) === value);

                  if (nextView) {
                    onViewChange(nextView.value);
                  }
                }}
              >
                {CALENDAR_VIEWS.map((item) => (
                  <DropdownMenu.RadioItem
                    key={item.value}
                    value={String(item.value)}
                    className="flex min-h-control-regular cursor-pointer items-center gap-2 rounded-control px-2 text-sm outline-none select-none data-highlighted:bg-surface-hover compact:min-h-control-touch"
                  >
                    <span className="grid size-icon-md shrink-0 place-items-center">
                      <DropdownMenu.ItemIndicator>
                        <Check className="size-icon-md" aria-hidden="true" />
                      </DropdownMenu.ItemIndicator>
                    </span>

                    <span className="flex-1">{item.label}</span>

                    {vimEnabled && (
                      <kbd aria-hidden="true" className={KBD_CLASS}>
                        {item.shortcut}
                      </kbd>
                    )}
                  </DropdownMenu.RadioItem>
                ))}
              </DropdownMenu.RadioGroup>
            </DropdownMenu.Content>
          </DropdownMenu.Portal>
        </DropdownMenu.Root>
      </div>
    </div>
  );
}
