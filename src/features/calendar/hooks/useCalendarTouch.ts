import { useState } from "react";
import type { RefObject } from "react";

import { calendarDateToLocalDate } from "../../../shared/calendarDate";
import type { CalendarEventMenuTarget } from "../components/CalendarEventMenu/CalendarEventMenu";
import type { CalendarDragHandler } from "../utils/calendarGesture.types";
import { getSlotSelection } from "../utils/calendarSelection";
import type { TimedCalendarSelection } from "../utils/calendarSelection";
import { getSlotMinute } from "../utils/timeGridGeometry";
import { useCalendarGestures } from "./useCalendarGestures";

interface UseCalendarTouchOptions {
  gestureRef: RefObject<HTMLDivElement | null>;
  alignmentRevision: number;
  navigationEnabled: boolean;
  snap: boolean;
  onNavigationStart: () => void;
  onSwipe: (direction: -1 | 1, count?: number) => void;
  onSelectDay: (date: Date) => void;
  onCreate: (date: Date, startMinute?: number) => void;
  onDrag?: CalendarDragHandler;
}

export function useCalendarTouch({
  gestureRef,
  alignmentRevision,
  navigationEnabled,
  snap,
  onNavigationStart,
  onSwipe,
  onSelectDay,
  onCreate,
  onDrag,
}: UseCalendarTouchOptions) {
  const [slot, setSlot] = useState<TimedCalendarSelection | null>(null);
  const [resizeEventId, setResizeEventId] = useState<string | null>(null);

  const [menu, setMenu] = useState<CalendarEventMenuTarget | null>(null);

  useCalendarGestures(
    gestureRef,
    {
      navigationEnabled,
      snap,
      onNavigationStart,
      onSwipe: (direction, count) => {
        setSlot(null);
        setResizeEventId(null);
        onSwipe(direction, count);
      },

      onTap: (target, clientY) => {
        const { date, gesture } = target.dataset;

        if (!date) {
          return;
        }

        if (resizeEventId) {
          setResizeEventId(null);
          return;
        }

        if (gesture === "day") {
          onSelectDay(calendarDateToLocalDate(date));
        } else if (gesture === "slot") {
          setSlot(getSlotSelection(date, getSlotMinute(target, clientY)));
        }
      },

      onLongPress: (target, clientY, clientX) => {
        const { date, gesture, eventId } = target.dataset;

        if (!date) {
          return;
        }

        const day = calendarDateToLocalDate(date);

        if (gesture === "event" && eventId) {
          setMenu({
            eventId,
            date: day,
            x: clientX,
            y: clientY,
          });

          return;
        }

        setSlot(null);

        onCreate(day, gesture === "slot" ? getSlotMinute(target, clientY) : undefined);
      },

      onDrag: onDrag
        ? (phase, session) => {
            if (phase === "start") {
              setSlot(null);
              setMenu(null);
            }

            onDrag(phase, session);
          }
        : undefined,
    },
    alignmentRevision,
  );

  return {
    slot,
    menu,
    resizeEventId,
    resize: setResizeEventId,
    closeMenu: () => setMenu(null),
  };
}
