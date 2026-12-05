import * as SelectPrimitive from "@radix-ui/react-select";
import { Check } from "lucide-react";

import type { SelectItem } from "./Select";
import { SHORTCUT_CLASS } from "./selectStyles";

interface SelectOptionProps {
  option: SelectItem<string>;
  showShortcut: boolean;
}

export function SelectOption({ option, showShortcut }: SelectOptionProps) {
  return (
    <SelectPrimitive.Item value={option.value} disabled={option.disabled} className="ds-menu-item">
      <span className="grid size-icon-md shrink-0 place-items-center">
        <SelectPrimitive.ItemIndicator>
          <Check className="size-icon-sm" aria-hidden="true" />
        </SelectPrimitive.ItemIndicator>
      </span>

      <span className="flex-1">
        <SelectPrimitive.ItemText>{option.label}</SelectPrimitive.ItemText>
      </span>

      {showShortcut && option.shortcut && (
        <kbd aria-hidden="true" className={SHORTCUT_CLASS}>
          {option.shortcut}
        </kbd>
      )}
    </SelectPrimitive.Item>
  );
}
