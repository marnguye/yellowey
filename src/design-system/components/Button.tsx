import type { ButtonHTMLAttributes } from "react";
import { buttonClasses } from "./buttonStyles";

export type ButtonVariant = "accent" | "neutral" | "quiet" | "danger";
export type ControlSize = "compact" | "regular" | "touch";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ControlSize;
}

export function Button({
  className,
  size = "regular",
  type = "button",
  variant = "neutral",
  ...props
}: ButtonProps) {
  return <button {...props} className={buttonClasses(variant, size, className)} type={type} />;
}
