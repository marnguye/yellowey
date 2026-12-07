import type { ButtonHTMLAttributes } from "react";
import type { Ref } from "react";
import type { LucideIcon } from "lucide-react";
import type { ControlSize } from "./Button";
import { buttonClasses } from "./buttonStyles";

export interface IconButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children"> {
  ref?: Ref<HTMLButtonElement>;
  "aria-label": string;
  icon: LucideIcon;
  size?: ControlSize;
}

const iconSizes: Record<ControlSize, string> = {
  compact:
    "size-control-compact min-w-control-compact pointer-coarse:size-control-touch pointer-coarse:min-w-control-touch",
  regular: "size-control-regular min-w-control-regular",
  touch: "size-control-touch min-w-control-touch",
};

export function IconButton({
  className,
  icon: Icon,
  ref,
  size = "regular",
  type = "button",
  ...props
}: IconButtonProps) {
  return (
    <button
      {...props}
      ref={ref}
      className={buttonClasses(
        "quiet",
        size,
        `p-0 text-secondary ${iconSizes[size]} ${className ?? ""}`,
      )}
      type={type}
    >
      <Icon className="size-icon-md shrink-0" aria-hidden="true" />
    </button>
  );
}
