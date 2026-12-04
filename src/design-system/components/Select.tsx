import { ChevronDown } from "lucide-react";
import type { SelectHTMLAttributes } from "react";

export function Select({ className, ...props }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <span className="relative inline-flex min-w-36 items-center">
      <select
        {...props}
        className={`min-h-control-regular w-full appearance-none rounded-control border border-border bg-surface py-0 pl-3 pr-8 text-sm text-primary cursor-pointer hover:bg-surface-hover focus-visible:border-focus focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus disabled:cursor-not-allowed disabled:text-disabled disabled:opacity-55 pointer-coarse:min-h-control-touch pointer-coarse:text-base ${className ?? ""}`}
      />
      <ChevronDown
        className="pointer-events-none absolute right-3 size-icon-sm text-secondary"
        aria-hidden="true"
      />
    </span>
  );
}
