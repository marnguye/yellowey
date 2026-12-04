import type { InputHTMLAttributes } from "react";

export function Input({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      {...props}
      className={`min-h-control-regular w-full rounded-control border border-border bg-surface px-3 text-sm text-primary placeholder:text-tertiary hover:bg-surface-hover focus-visible:border-focus focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus disabled:cursor-not-allowed disabled:text-disabled disabled:opacity-55 pointer-coarse:min-h-control-touch pointer-coarse:text-base ${className ?? ""}`}
    />
  );
}
