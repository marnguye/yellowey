import * as SelectPrimitive from "@radix-ui/react-select";
import { useState } from "react";
import type { KeyboardEvent } from "react";

import { SelectContent } from "./SelectContent";
import { SelectTrigger } from "./SelectTrigger";

export interface SelectItem<T extends string> {
  value: T;
  label: string;
  shortcut?: string;
  disabled?: boolean;
}

export interface SelectProps<T extends string> {
  value: T;
  options: readonly SelectItem<T>[];
  onChange: (value: T) => void;
  label: string;
  placeholder?: string;
  size?: "compact" | "regular";
  disabled?: boolean;
  invalid?: boolean;
  showShortcuts?: boolean;
  className?: string;
}

export function Select<T extends string>({
  value,
  options,
  onChange,
  label,
  placeholder,
  size = "regular",
  disabled,
  invalid,
  showShortcuts = false,
  className,
}: SelectProps<T>) {
  const [open, setOpen] = useState(false);
  const selected = options.find((option) => option.value === value);

  function select(next: string) {
    const option = options.find((item) => item.value === next);

    if (option) {
      onChange(option.value);
    }
  }

  function handleShortcut(event: KeyboardEvent) {
    if (!showShortcuts || event.repeat || event.nativeEvent.isComposing) {
      return;
    }

    if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) {
      return;
    }

    const option = options.find((item) => item.shortcut === event.key && !item.disabled);

    if (!option) {
      return;
    }

    event.preventDefault();
    event.stopPropagation();
    onChange(option.value);
    setOpen(false);
  }

  return (
    <SelectPrimitive.Root
      value={value}
      onValueChange={select}
      open={open}
      onOpenChange={setOpen}
      disabled={disabled}
    >
      <SelectTrigger
        label={label}
        placeholder={placeholder}
        shortcut={showShortcuts ? selected?.shortcut : undefined}
        size={size}
        invalid={invalid}
        className={className}
      />

      <SelectContent
        options={options}
        showShortcuts={showShortcuts}
        onKeyDownCapture={handleShortcut}
      />
    </SelectPrimitive.Root>
  );
}
