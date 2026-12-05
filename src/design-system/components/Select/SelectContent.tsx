import * as SelectPrimitive from "@radix-ui/react-select";
import type { KeyboardEventHandler } from "react";

import type { SelectItem } from "./Select";
import { SelectOption } from "./SelectOption";

interface SelectContentProps {
  options: readonly SelectItem<string>[];
  showShortcuts: boolean;
  onKeyDownCapture: KeyboardEventHandler;
}

export function SelectContent({ options, showShortcuts, onKeyDownCapture }: SelectContentProps) {
  return (
    <SelectPrimitive.Portal>
      <SelectPrimitive.Content
        position="popper"
        align="end"
        sideOffset={6}
        collisionPadding={12}
        className="ds-popover z-50 max-h-[var(--radix-select-content-available-height)] min-w-[max(10rem,var(--radix-select-trigger-width))] overflow-hidden"
        data-keyboard-ignore
        onKeyDownCapture={onKeyDownCapture}
      >
        <SelectPrimitive.Viewport className="p-1">
          {options.map((option) => (
            <SelectOption key={option.value} option={option} showShortcut={showShortcuts} />
          ))}
        </SelectPrimitive.Viewport>
      </SelectPrimitive.Content>
    </SelectPrimitive.Portal>
  );
}
