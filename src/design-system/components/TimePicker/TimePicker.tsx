import * as Popover from "@radix-ui/react-popover";
import { useId, useState } from "react";
import type { KeyboardEvent } from "react";
import { getInputLockProps } from "../../utils/inputLock";
import { TimePickerContent } from "./TimePickerContent";
import { useTimeInput } from "./useTimeInput";
import { getTimeOptions, parseTime } from "./timeValue";
import type { TimePickerFormat } from "./timeValue";

export interface TimePickerProps {
  value: string;
  onChange: (value: string) => void;
  label: string;
  format?: TimePickerFormat;
  disabled?: boolean;
  invalid?: boolean;
  className?: string;
  inputLocked?: boolean;
  openOnEnter?: boolean;
  preserveDraftOnEscape?: boolean;
}

export function TimePicker({
  value,
  onChange,
  label,
  format = "24h",
  disabled,
  invalid,
  className,
  inputLocked = false,
  openOnEnter = false,
  preserveDraftOnEscape = false,
}: TimePickerProps) {
  const {
    ref,
    text,
    invalid: draftInvalid,
    commit,
    change,
    blur,
    keyDown,
  } = useTimeInput(value, onChange, format, preserveDraftOnEscape);

  const listId = useId();
  const [open, setOpen] = useState(false);
  const [activeTime, setActiveTime] = useState(value);

  const options = getTimeOptions(value);

  function openPicker() {
    if (disabled || ref.current?.matches(":disabled")) {
      return;
    }

    const current = parseTime(text, format);

    if (current) {
      commit(current);
    }

    setActiveTime(current ?? value);
    setOpen(true);
  }

  function selectTime(time: string) {
    commit(time);
    setOpen(false);
    ref.current?.focus({ preventScroll: true });
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.nativeEvent.isComposing) {
      return;
    }

    if (event.key === "Tab") {
      setOpen(false);
      return;
    }

    if (event.metaKey || event.ctrlKey) {
      setOpen(false);
      keyDown(event);
      return;
    }

    if (!open && openOnEnter && event.key === "Enter" && !event.altKey && !event.shiftKey) {
      event.preventDefault();
      event.stopPropagation();
      openPicker();
      return;
    }

    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      event.stopPropagation();

      if (!open) {
        openPicker();
        return;
      }

      const index = Math.max(0, options.indexOf(activeTime));
      const direction = event.key === "ArrowDown" ? 1 : -1;
      const next = Math.max(0, Math.min(options.length - 1, index + direction));

      setActiveTime(options[next] ?? value);
      return;
    }

    if (open && event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      setOpen(false);
      return;
    }

    if (open && event.key === "Enter") {
      event.preventDefault();
      event.stopPropagation();
      selectTime(activeTime);
      return;
    }

    keyDown(event);
  }

  return (
    <Popover.Root open={open && !disabled} onOpenChange={setOpen}>
      <Popover.Anchor asChild>
        <span
          className={`flex min-w-0 items-center rounded-control bg-surface-muted focus-within:bg-surface-hover ${className ?? ""}`}
        >
          <input
            ref={ref}
            type="text"
            role="combobox"
            inputMode="numeric"
            autoComplete="off"
            maxLength={8}
            className={`ds-field min-h-control-regular min-w-0 ${
              format === "12h" ? "w-[5.5rem]" : "w-[3.75rem]"
            } px-2 text-center text-sm tabular-nums pointer-coarse:min-h-control-touch pointer-coarse:text-base`}
            data-field-variant="inline"
            data-keyboard-ignore
            aria-label={label}
            aria-autocomplete="none"
            aria-haspopup="listbox"
            aria-expanded={open && !disabled}
            aria-controls={open ? listId : undefined}
            aria-activedescendant={open ? `${listId}-${activeTime}` : undefined}
            aria-invalid={invalid || draftInvalid || undefined}
            value={text}
            disabled={disabled}
            required
            onClick={() => {
              if (!open) openPicker();
            }}
            onChange={(event) => {
              if (inputLocked) return;

              setOpen(false);
              change(event.target.value);
            }}
            onBlur={blur}
            onKeyDown={handleKeyDown}
            {...getInputLockProps(inputLocked)}
          />
        </span>
      </Popover.Anchor>

      <TimePickerContent
        id={listId}
        inputRef={ref}
        options={options}
        value={value}
        activeTime={activeTime}
        label={label}
        format={format}
        onSelect={selectTime}
      />
    </Popover.Root>
  );
}
