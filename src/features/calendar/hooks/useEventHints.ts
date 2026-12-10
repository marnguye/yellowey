import { useCallback, useLayoutEffect, useRef, useState } from "react";
import type { RefObject } from "react";

import {
  collectEventHintCandidates,
  type EventHintCandidate,
} from "../utils/collectEventHintCandidates";
import { createEventHintLabels, EVENT_HINT_ALPHABET } from "../utils/eventHintLabels";

interface EventHintTarget extends EventHintCandidate {
  label: string;
}

interface EventHintSession {
  targets: readonly EventHintTarget[];
  prefix: string;
}

interface EventHintsOptions {
  rootRef: RefObject<HTMLDivElement | null>;
  enabled: boolean;
  sessionKey: string;
  candidatesVersion: readonly unknown[];
  onSelect: (candidate: EventHintCandidate) => void;
}

const EMPTY_TARGETS: readonly EventHintTarget[] = [];

function candidatesMatch(
  targets: readonly EventHintTarget[],
  candidates: readonly EventHintCandidate[],
): boolean {
  return (
    targets.length === candidates.length &&
    targets.every(
      (target, index) =>
        target.eventId === candidates[index]?.eventId && target.date === candidates[index]?.date,
    )
  );
}

export function useEventHints({
  rootRef,
  enabled,
  sessionKey,
  candidatesVersion,
  onSelect,
}: EventHintsOptions) {
  const [session, setSession] = useState<EventHintSession | null>(null);

  const sessionRef = useRef<EventHintSession | null>(null);

  const update = useCallback((next: EventHintSession | null) => {
    sessionRef.current = next;
    setSession(next);
  }, []);

  const cancel = useCallback(() => {
    if (sessionRef.current !== null) {
      update(null);
    }
  }, [update]);

  useLayoutEffect(() => {
    cancel();
  }, [enabled, sessionKey, candidatesVersion, cancel]);

  useLayoutEffect(() => {
    window.addEventListener("blur", cancel);
    window.addEventListener("resize", cancel);
    window.addEventListener("scroll", cancel, true);

    document.addEventListener("pointerdown", cancel, true);
    document.addEventListener("visibilitychange", cancel);

    return () => {
      window.removeEventListener("blur", cancel);
      window.removeEventListener("resize", cancel);
      window.removeEventListener("scroll", cancel, true);

      document.removeEventListener("pointerdown", cancel, true);
      document.removeEventListener("visibilitychange", cancel);
    };
  }, [cancel]);

  function open(): boolean {
    const root = rootRef.current;

    if (!enabled || !root?.isConnected) {
      cancel();
      return false;
    }

    root.focus({ preventScroll: true });

    const candidates = collectEventHintCandidates(root);

    if (candidates.length === 0) {
      cancel();
      return false;
    }

    const labels = createEventHintLabels(candidates.length);

    update({
      targets: candidates.map((candidate, index) => ({
        ...candidate,
        label: labels[index],
      })),
      prefix: "",
    });

    return true;
  }

  function handleKeyDown(event: KeyboardEvent): boolean {
    const current = sessionRef.current;

    if (!current) {
      return false;
    }

    if (!enabled) {
      cancel();
      return false;
    }

    if (event.defaultPrevented || event.isComposing || event.keyCode === 229) {
      return false;
    }

    if (event.metaKey || event.ctrlKey || event.altKey) {
      cancel();
      return false;
    }

    event.preventDefault();
    event.stopPropagation();

    if (event.repeat) {
      return true;
    }

    if (event.key === "Escape") {
      cancel();
      return true;
    }

    if (event.key === "Backspace") {
      if (current.prefix !== "") {
        update({
          ...current,
          prefix: current.prefix.slice(0, -1),
        });
      }

      return true;
    }

    if (event.key.length !== 1 || !EVENT_HINT_ALPHABET.includes(event.key)) {
      return true;
    }

    const root = rootRef.current;

    if (!root?.isConnected || !candidatesMatch(current.targets, collectEventHintCandidates(root))) {
      cancel();
      return true;
    }

    const prefix = current.prefix + event.key;

    const matching = current.targets.filter((target) => target.label.startsWith(prefix));

    if (matching.length === 0) {
      return true;
    }

    const exact = matching.find((target) => target.label === prefix);

    if (exact) {
      cancel();

      onSelect({
        eventId: exact.eventId,
        date: exact.date,
      });

      return true;
    }

    update({ ...current, prefix });

    return true;
  }

  const active = enabled && session !== null;

  return {
    active,
    prefix: active ? session.prefix : "",
    targets: active ? session.targets : EMPTY_TARGETS,
    open,
    cancel,
    handleKeyDown,
  };
}
