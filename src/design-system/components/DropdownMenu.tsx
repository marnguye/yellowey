import * as DropdownMenuPrimitive from "@radix-ui/react-dropdown-menu";
import { ChevronDown } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Fragment } from "react";
import { Button } from "./Button";
import { IconButton } from "./IconButton";

export interface DropdownMenuItem {
  label: string;
  onSelect?: () => void;
  disabled?: boolean;
  separatorBefore?: boolean;
  destructive?: boolean;
}

type DropdownMenuProps = {
  items: DropdownMenuItem[];
  disabled?: boolean;
  triggerClassName?: string;
} & (
  | { label: string; icon?: never; triggerAriaLabel?: never }
  | { label?: never; icon: LucideIcon; triggerAriaLabel: string }
);

export function DropdownMenu(props: DropdownMenuProps) {
  const { items } = props;
  return (
    <DropdownMenuPrimitive.Root>
      <DropdownMenuPrimitive.Trigger asChild>
        {props.icon ? (
          <IconButton
            icon={props.icon}
            aria-label={props.triggerAriaLabel}
            size="compact"
            disabled={props.disabled}
            className={props.triggerClassName}
          />
        ) : (
          <Button className={`gap-2 ${props.triggerClassName ?? ""}`} disabled={props.disabled}>
            {props.label}
            <ChevronDown className="size-icon-md" aria-hidden="true" />
          </Button>
        )}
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
                className={`ds-menu-item pointer-coarse:min-h-control-touch ${item.destructive ? "text-danger" : "text-primary"}`}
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
