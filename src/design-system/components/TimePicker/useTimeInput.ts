import { useLayoutEffect, useRef, useState } from "react";
import type { KeyboardEvent } from "react";
import { flushSync } from "react-dom";

import { formatTimeValue, isCompleteTime, parseTime } from "./timeValue";
import type { TimePickerFormat } from "./timeValue";

export function useTimeInput(
  value: string,
  onChange: (value: string) => void,
  format: TimePickerFormat = "24h",
  preserveDraftOnEscape = false,
) {
  const ref = useRef<HTMLInputElement>(null);
  const [draft, setDraft] = useState<string | null>(null);
  const invalid = draft !== null && parseTime(draft, format) === null;

  useLayoutEffect(() => {
    ref.current?.setCustomValidity(
      invalid
        ? format === "12h"
          ? "Enter a time such as 9:30 AM."
          : "Enter a time between 00:00 and 23:59."
        : "",
    );
  }, [invalid, format]);

  function commit(next: string): boolean {
    const time = parseTime(next, format);

    if (!time) {
      return false;
    }

    setDraft(null);

    if (time !== value) {
      onChange(time);
    }

    return true;
  }

  function change(next: string) {
    setDraft(next);

    if (isCompleteTime(next, format)) {
      commit(next);
    }
  }

  function blur() {
    if (draft !== null) {
      commit(draft);
    }
  }

  function keyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.nativeEvent.isComposing || draft === null) {
      return;
    }

    if (event.key === "Enter") {
      if (!event.metaKey && !event.ctrlKey) {
        event.preventDefault();
      }

      flushSync(() => commit(draft));
    } else if (event.key === "Escape") {
      if (preserveDraftOnEscape) return;
      event.preventDefault();
      setDraft(null);
    }
  }

  return {
    ref,
    text: draft ?? formatTimeValue(value, format),
    invalid,
    commit,
    change,
    blur,
    keyDown,
  };
}
