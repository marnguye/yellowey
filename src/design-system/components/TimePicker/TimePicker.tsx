import * as Popover from "@radix-ui/react-popover";
import { ChevronDown } from "lucide-react";
import { useState } from "react";

import { IconButton } from "../IconButton";
import { TimePickerContent } from "./TimePickerContent";
import { useTimeInput } from "./useTimeInput";

export interface TimePickerProps {
  value: string;
  onChange: (value: string) => void;
  label: string;
  disabled?: boolean;
  invalid?: boolean;
  className?: string;
}

export function TimePicker({
  value,
  onChange,
  label,
  disabled,
  invalid,
  className,
}: TimePickerProps) {
  const {
    ref,
    text,
    invalid: draftInvalid,
    commit,
    change,
    blur,
    keyDown,
  } = useTimeInput(value, onChange);

  const [open, setOpen] = useState(false);

  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <span
        className={`flex min-w-0 items-center rounded-control bg-surface-muted focus-within:bg-surface-hover ${className ?? ""}`}
      >
        <input
          ref={ref}
          type="text"
          inputMode="numeric"
          autoComplete="off"
          maxLength={5}
          className="ds-field min-h-control-regular w-[3.75rem] min-w-0 px-2 text-sm tabular-nums pointer-coarse:min-h-control-touch pointer-coarse:text-base"
          data-field-variant="inline"
          aria-label={label}
          aria-invalid={invalid || draftInvalid || undefined}
          value={text}
          disabled={disabled}
          required
          onChange={(event) => change(event.target.value)}
          onBlur={blur}
          onKeyDown={keyDown}
        />

        <Popover.Trigger asChild>
          <IconButton
            icon={ChevronDown}
            size="compact"
            aria-label={`Choose ${label.toLowerCase()}`}
            disabled={disabled}
            data-keyboard-ignore
          />
        </Popover.Trigger>
      </span>

      <TimePickerContent
        value={value}
        label={label}
        onSelect={(next) => {
          commit(next);

          if (next.split(":")[1] !== value.split(":")[1]) {
            setOpen(false);
          }
        }}
      />
    </Popover.Root>
  );
}
