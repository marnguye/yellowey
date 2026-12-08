import { useLayoutEffect, useRef, useState } from "react";

import { addMonths, getDateKey, getToday } from "../../../shared/calendarDate";
import { clampDate, isMonthDisabled, isWithinRange, parseDate, withMonth } from "./datePickerDates";
import type { DateRange } from "./datePickerDates";

export type DatePickerPanel = "days" | "months" | "years";

export function useDatePicker(value: string, range: DateRange, onChange: (value: string) => void) {
  const [open, setOpen] = useState(false);
  const [panel, setPanel] = useState<DatePickerPanel>("days");
  const [focusedDate, setFocusedDate] = useState(() => parseDate(value) ?? getToday());
  const contentRef = useRef<HTMLDivElement>(null);
  const focusPendingRef = useRef(false);
  const restoreFocusOnCloseRef = useRef(false);

  useLayoutEffect(() => {
    if (!open || !focusPendingRef.current) {
      return;
    }

    focusPendingRef.current = false;
    focusCurrent();
  });

  function focusCurrent() {
    const target = contentRef.current?.querySelector<HTMLElement>("[data-autofocus]");

    target?.focus({ preventScroll: true });
    target?.scrollIntoView?.({ block: "center" });
  }

  function changeOpen(next: boolean, initialValue = value) {
    setOpen(next);

    if (next) {
      restoreFocusOnCloseRef.current = false;
      setPanel("days");
      setFocusedDate(clampDate(parseDate(initialValue) ?? getToday(), range));
    }
  }

  function focusDate(date: Date) {
    focusPendingRef.current = true;
    setFocusedDate(clampDate(date, range));
  }

  function showPanel(next: DatePickerPanel) {
    focusPendingRef.current = true;
    setPanel((current) => (current === next ? "days" : next));
  }

  function showMonth(year: number, month: number) {
    const next = withMonth(focusedDate, year, month);

    if (!isMonthDisabled(next, range)) {
      focusDate(next);
      setPanel("days");
    }
  }

  function stepMonth(amount: -1 | 1) {
    const next = addMonths(focusedDate, amount);

    if (!isMonthDisabled(next, range)) {
      setFocusedDate(clampDate(next, range));
    }
  }

  function selectDate(date: Date) {
    if (isWithinRange(date, range)) {
      restoreFocusOnCloseRef.current = true;
      onChange(getDateKey(date));
      setOpen(false);
    }
  }

  function setRestoreFocusOnClose(restore: boolean) {
    restoreFocusOnCloseRef.current = restore;
  }

  function consumeRestoreFocusOnClose() {
    const restore = restoreFocusOnCloseRef.current;
    restoreFocusOnCloseRef.current = false;
    return restore;
  }

  const picker = {
    open,
    panel,
    focusedDate,
    focusCurrent,
    changeOpen,
    focusDate,
    showPanel,
    showMonth,
    stepMonth,
    selectDate,
    restoreFocusOnCloseRef,
    setRestoreFocusOnClose,
    consumeRestoreFocusOnClose,
  };

  return { contentRef, picker };
}

export type DatePickerState = ReturnType<typeof useDatePicker>["picker"];
