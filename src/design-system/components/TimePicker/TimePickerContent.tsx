import * as Popover from "@radix-ui/react-popover";

import { to12Hour } from "./timeValue";
import type { TimePickerFormat } from "./timeValue";

interface TimePickerContentProps {
  value: string;
  label: string;
  format: TimePickerFormat;
  onSelect: (value: string) => void;
}

const TIME_OPTIONS = Array.from({ length: 96 }, (_, index) => {
  const hour = Math.floor(index / 4);
  const minute = (index % 4) * 15;

  return `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
});

function formatOption(value: string, format: TimePickerFormat): string {
  if (format === "24h") return value;

  const time = to12Hour(value);
  const minute = value.slice(3, 5);

  return `${time.hour}:${minute} ${time.period}`;
}

export function TimePickerContent({ value, label, format, onSelect }: TimePickerContentProps) {
  const options = TIME_OPTIONS.includes(value) ? TIME_OPTIONS : [...TIME_OPTIONS, value].sort();

  return (
    <Popover.Portal>
      <Popover.Content
        align="end"
        sideOffset={4}
        collisionPadding={8}
        aria-label={`${label} picker`}
        className="ds-popover z-50 p-1"
        data-keyboard-ignore
        onKeyDown={(event) => {
          event.stopPropagation();

          if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) {
            return;
          }

          event.preventDefault();

          const buttons = Array.from(
            event.currentTarget.querySelectorAll<HTMLButtonElement>("button"),
          );

          const index = buttons.findIndex((button) => button === document.activeElement);

          const nextIndex =
            event.key === "Home"
              ? 0
              : event.key === "End"
                ? buttons.length - 1
                : event.key === "ArrowDown"
                  ? Math.min(index + 1, buttons.length - 1)
                  : Math.max(index - 1, 0);

          buttons[nextIndex]?.focus();
        }}
        onOpenAutoFocus={(event) => {
          event.preventDefault();

          const content = event.currentTarget as HTMLElement;

          requestAnimationFrame(() => {
            requestAnimationFrame(() => {
              const selected = content.querySelector<HTMLButtonElement>('[aria-pressed="true"]');

              if (!selected) return;

              selected.focus({ preventScroll: true });

              selected.scrollIntoView({
                block: "center",
                inline: "nearest",
                behavior: "instant",
              });
            });
          });
        }}
      >
        <div
          className="flex max-h-[min(18rem,calc(var(--radix-popover-content-available-height)-8px))] min-w-[4.75rem] flex-col overflow-y-auto overscroll-contain [scrollbar-width:thin]"
          role="group"
          aria-label="Available times"
        >
          {options.map((option) => (
            <button
              key={option}
              type="button"
              className="min-h-8 shrink-0 rounded-control px-3 text-left text-sm tabular-nums text-primary hover:bg-surface-hover focus-visible:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-focus aria-pressed:bg-surface-muted aria-pressed:font-medium pointer-coarse:min-h-control-touch"
              aria-pressed={option === value}
              onClick={() => onSelect(option)}
            >
              {formatOption(option, format)}
            </button>
          ))}
        </div>
      </Popover.Content>
    </Popover.Portal>
  );
}
