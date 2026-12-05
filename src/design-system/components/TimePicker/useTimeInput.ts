import { useLayoutEffect, useRef, useState } from "react";
import type { KeyboardEvent } from "react";
import { flushSync } from "react-dom";

import { isCompleteTime, parseTime } from "./timeValue";

export function useTimeInput(value: string, onChange: (value: string) => void) {
  const ref = useRef<HTMLInputElement>(null);
  const [draft, setDraft] = useState<string | null>(null);
  const invalid = draft !== null && parseTime(draft) === null;

  useLayoutEffect(() => {
    ref.current?.setCustomValidity(invalid ? "Enter a time between 00:00 and 23:59." : "");
  }, [invalid]);

  function commit(next: string): boolean {
    const time = parseTime(next);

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

    if (isCompleteTime(next)) {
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
      event.preventDefault();
      setDraft(null);
    }
  }

  return { ref, text: draft ?? value, invalid, commit, change, blur, keyDown };
}
