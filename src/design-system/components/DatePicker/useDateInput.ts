import { useLayoutEffect, useRef, useState } from "react";
import type { KeyboardEvent } from "react";
import { flushSync } from "react-dom";

import { formatCalendarDate } from "../../../shared/dateFormat";
import type { DateFormat } from "../../../shared/dateFormat";

import { isWithinRange, parseDate, parseDateInput } from "./datePickerDates";
import type { DateRange } from "./datePickerDates";

export function useDateInput(
  value: string,
  onChange: (value: string) => void,
  format: DateFormat,
  range: DateRange,
  preserveDraftOnEscape = false,
) {
  const ref = useRef<HTMLInputElement>(null);
  const [draft, setDraft] = useState<string | null>(null);

  function validate(input: string): string | null {
    const next = parseDateInput(input, format);
    const date = parseDate(next ?? undefined);

    return next && date && isWithinRange(date, range) ? next : null;
  }

  const committedDate = parseDate(value);
  const invalid =
    draft === null
      ? !committedDate || !isWithinRange(committedDate, range)
      : validate(draft) === null;

  useLayoutEffect(() => {
    ref.current?.setCustomValidity(invalid ? "Enter a valid date within the allowed range." : "");
  }, [invalid]);

  function commit(input: string): boolean {
    const next = validate(input);

    if (!next) {
      return false;
    }

    setDraft(null);

    if (next !== value) {
      onChange(next);
    }

    return true;
  }

  function change(next: string) {
    setDraft(next);
  }

  function blur() {
    if (draft !== null) {
      commit(draft);
    }
  }

  function reset() {
    setDraft(null);
  }

  function keyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.nativeEvent.isComposing || draft === null) {
      return;
    }

    if (event.key === "Escape") {
      if (preserveDraftOnEscape) return;
      event.preventDefault();
      event.stopPropagation();
      reset();
      return;
    }

    if (event.key === "Enter") {
      if (!event.metaKey && !event.ctrlKey) {
        event.preventDefault();
      }

      flushSync(() => commit(draft));
    }
  }

  return {
    ref,
    text: draft ?? (parseDate(value) ? formatCalendarDate(value, format) : ""),
    invalid,
    commit,
    change,
    blur,
    reset,
    keyDown,
  };
}
