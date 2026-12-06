import { useId } from "react";
import type { ReactNode } from "react";

import { ChevronRight } from "lucide-react";

interface CalendarSidebarSectionProps {
  title: string;
  expanded: boolean;
  onToggle: () => void;
  children: ReactNode;
  actions?: ReactNode;
  flexible?: boolean;
}

export function CalendarSidebarSection({
  title,
  expanded,
  onToggle,
  children,
  actions,
  flexible = false,
}: CalendarSidebarSectionProps) {
  const id = useId();

  return (
    <section
      className="calendar-sidebar__section"
      data-expanded={expanded}
      data-flexible={flexible}
      aria-labelledby={`${id}-heading`}
    >
      <div className="calendar-sidebar__section-header">
        <h2 id={`${id}-heading`} className="m-0 min-w-0 flex-1">
          <button
            type="button"
            className="calendar-sidebar__section-toggle"
            aria-expanded={expanded}
            aria-controls={`${id}-content`}
            onClick={onToggle}
          >
            <ChevronRight
              className="size-icon-sm shrink-0 text-tertiary transition-transform"
              aria-hidden="true"
              style={{
                transform: expanded ? "rotate(90deg)" : undefined,
              }}
            />

            <span className="min-w-0 truncate">{title}</span>
          </button>
        </h2>

        {actions && <div className="flex shrink-0 items-center">{actions}</div>}
      </div>

      <div id={`${id}-content`} className="calendar-sidebar__section-content" hidden={!expanded}>
        {children}
      </div>
    </section>
  );
}
