import * as Popover from "@radix-ui/react-popover";

import { from12Hour, to12Hour } from "./timeValue";
import type { TimePickerFormat } from "./timeValue";

interface TimePickerContentProps {
  value: string;
  label: string;
  format: TimePickerFormat;
  onSelect: (value: string) => void;
}

const HOURS_24 = Array.from({ length: 24 }, (_, hour) => String(hour).padStart(2, "0"));
const HOURS_12 = Array.from({ length: 12 }, (_, index) => String(index + 1));
const MINUTES = ["00", "15", "30", "45"];
const PERIODS = ["AM", "PM"] as const;

export function TimePickerContent({ value, label, format, onSelect }: TimePickerContentProps) {
  const [hour = "00", minute = "00"] = value.split(":");
  const twelve = to12Hour(value);
  const columns =
    format === "12h"
      ? [
          {
            name: "Hour",
            options: HOURS_12,
            current: String(twelve.hour),
            build: (next: string) => from12Hour(Number(next), minute, twelve.period),
          },
          {
            name: "Minute",
            options: MINUTES,
            current: minute,
            build: (next: string) => from12Hour(twelve.hour, next, twelve.period),
          },
          {
            name: "Period",
            options: PERIODS as readonly string[],
            current: twelve.period,
            build: (next: string) => from12Hour(twelve.hour, minute, next as "AM" | "PM"),
          },
        ]
      : [
          {
            name: "Hour",
            options: HOURS_24,
            current: hour,
            build: (next: string) => `${next}:${minute}`,
          },
          {
            name: "Minute",
            options: MINUTES,
            current: minute,
            build: (next: string) => `${hour}:${next}`,
          },
        ];

  return (
    <Popover.Portal>
      <Popover.Content
        align="end"
        sideOffset={6}
        collisionPadding={8}
        aria-label={`${label} picker`}
        className="ds-popover z-50 flex gap-1 p-1"
        data-keyboard-ignore
        onKeyDown={(event) => event.stopPropagation()}
        onOpenAutoFocus={(event) => {
          event.preventDefault();
          const content = event.currentTarget as HTMLElement;
          const selected = content.querySelectorAll<HTMLElement>('[aria-pressed="true"]');

          (selected[0] ?? content.querySelector("button"))?.focus({ preventScroll: true });
          requestAnimationFrame(() =>
            requestAnimationFrame(() =>
              selected.forEach((element) => element.scrollIntoView?.({ block: "center" })),
            ),
          );
        }}
      >
        {columns.map((column) => (
          <div
            key={column.name}
            className="flex max-h-[min(15rem,var(--radix-popover-content-available-height))] w-16 flex-col gap-0.5 overflow-y-auto overscroll-contain"
            role="group"
            aria-label={column.name}
          >
            {column.options.map((option) => (
              <button
                key={option}
                type="button"
                className="ds-option shrink-0"
                aria-label={`${column.name} ${option}`}
                aria-pressed={option === column.current}
                onClick={() => onSelect(column.build(option))}
              >
                {option}
              </button>
            ))}
          </div>
        ))}
      </Popover.Content>
    </Popover.Portal>
  );
}
