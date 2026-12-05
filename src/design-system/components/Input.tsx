import type { InputHTMLAttributes } from "react";

export function Input({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      {...props}
      className={`ds-field min-h-control-regular w-full px-3 text-sm placeholder:text-tertiary disabled:cursor-not-allowed disabled:text-disabled pointer-coarse:min-h-control-touch pointer-coarse:text-base ${className ?? ""}`}
    />
  );
}
