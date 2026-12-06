import type { ReactNode } from "react";

import type { CalendarPeriodPage } from "../../utils/calendarPeriod";
import "./CalendarPager.css";

interface CalendarPagerProps {
  pages: readonly CalendarPeriodPage[];
  className?: string;
  children: (page: CalendarPeriodPage) => ReactNode;
}

export function CalendarPager({ pages, className = "", children }: CalendarPagerProps) {
  return (
    <div className={`calendar-pager ${className}`}>
      <div className="calendar-pager__track" data-pager-track>
        {pages.map((page) => (
          <div
            key={page.key}
            className="calendar-pager__page"
            data-pager-current={page.offset === 0 || undefined}
            aria-hidden={page.offset !== 0 || undefined}
            inert={page.offset !== 0}
          >
            {children(page)}
          </div>
        ))}
      </div>
    </div>
  );
}
