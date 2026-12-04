import * as DropdownMenuPrimitive from "@radix-ui/react-dropdown-menu";
import { ChevronDown } from "lucide-react";
import { Fragment } from "react";
import { Button } from "./Button";

export interface DropdownMenuItem {
  label: string;
  onSelect?: () => void;
  disabled?: boolean;
  separatorBefore?: boolean;
}

export function DropdownMenu({ items, label }: { items: DropdownMenuItem[]; label: string }) {
  return (
    <DropdownMenuPrimitive.Root>
      <DropdownMenuPrimitive.Trigger asChild>
        <Button className="gap-2">
          {label}
          <ChevronDown className="size-icon-md" aria-hidden="true" />
        </Button>
      </DropdownMenuPrimitive.Trigger>
      <DropdownMenuPrimitive.Portal>
        <DropdownMenuPrimitive.Content
          className="z-30 min-w-40 rounded-panel border border-border bg-surface p-1 text-sm text-primary"
          sideOffset={4}
        >
          {items.map((item) => (
            <Fragment key={item.label}>
              {item.separatorBefore && (
                <DropdownMenuPrimitive.Separator className="my-1 h-px bg-border" />
              )}
              <DropdownMenuPrimitive.Item
                className="flex min-h-control-regular items-center gap-2 rounded-sm px-2 text-primary cursor-default outline-none select-none data-[highlighted]:bg-surface-hover data-[disabled]:pointer-events-none data-[disabled]:text-disabled pointer-coarse:min-h-control-touch"
                disabled={item.disabled}
                onSelect={item.onSelect}
              >
                {item.label}
              </DropdownMenuPrimitive.Item>
            </Fragment>
          ))}
        </DropdownMenuPrimitive.Content>
      </DropdownMenuPrimitive.Portal>
    </DropdownMenuPrimitive.Root>
  );
}
