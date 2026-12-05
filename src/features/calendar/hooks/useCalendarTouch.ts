import { useRef, useState } from "react";

import { calendarDateToLocalDate } from "../../../shared/calendarDate";
import type { CalendarEventMenuTarget } from "../components/CalendarEventMenu/CalendarEventMenu";
import { useCalendarGestures } from "./useCalendarGestures";

interface UseCalendarTouchOptions {
  onSwipe: (direction: -1 | 1) => void;
  onSelectDay: (date: Date) => void;
  onCreate: (date: Date, startMinute?: number) => void;
}

function getSlotMinute(column: HTMLElement, clientY: number): number {
  const bounds = column.getBoundingClientRect();
  const quarter = Math.floor(((clientY - bounds.top) / bounds.height) * 96) || 0;

  return Math.max(0, Math.min(95, quarter)) * 15;
}

export function useCalendarTouch({ onSwipe, onSelectDay, onCreate }: UseCalendarTouchOptions) {
  const ref = useRef<HTMLDivElement>(null);
  const [slot, setSlot] = useState<{ date: string; minute: number } | null>(null);
  const [menu, setMenu] = useState<CalendarEventMenuTarget | null>(null);

  useCalendarGestures(ref, {
    onSwipe: (direction) => {
      setSlot(null);
      onSwipe(direction);
    },
    onTap: (target, clientY) => {
      const { date, gesture } = target.dataset;

      if (!date) {
        return;
      }

      if (gesture === "day") {
        onSelectDay(calendarDateToLocalDate(date));
      } else {
        setSlot({ date, minute: getSlotMinute(target, clientY) });
      }
    },
    onLongPress: (target, clientY, clientX) => {
      const { date, gesture, eventId } = target.dataset;

      if (!date) {
        return;
      }

      const day = calendarDateToLocalDate(date);

      if (gesture === "event" && eventId) {
        setMenu({ eventId, date: day, x: clientX, y: clientY });
        return;
      }

      setSlot(null);
      onCreate(day, gesture === "day" ? undefined : getSlotMinute(target, clientY));
    },
  });

  return { gestureRef: ref, slot, menu, closeMenu: () => setMenu(null) };
}
