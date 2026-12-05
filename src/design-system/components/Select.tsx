import { ChevronDown } from "lucide-react";
import type { SelectHTMLAttributes } from "react";

export function Select({ className, ...props }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <span className="relative inline-flex min-w-36 items-center">
      <select
        {...props}
        className={`ds-field min-h-control-regular w-full appearance-none py-0 pl-3 pr-8 text-sm cursor-pointer disabled:cursor-not-allowed disabled:text-disabled pointer-coarse:min-h-control-touch pointer-coarse:text-base ${className ?? ""}`}
      />
      <ChevronDown
        className="pointer-events-none absolute right-3 size-icon-sm text-secondary"
        aria-hidden="true"
      />
    </span>
  );
}
