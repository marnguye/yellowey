import { useEffect } from "react";

import type { CommandRegistry } from "../commands/command.types";
import { VIM_KEYBINDINGS } from "./keybindings";

const SEQUENCE_TIMEOUT = 800;

const IGNORED_TARGETS = [
  "input",
  "textarea",
  "select",
  "a[href]",
  '[contenteditable]:not([contenteditable="false"])',
  '[role="textbox"]',
  '[role="combobox"]',
  '[role="dialog"]',
  '[role="menu"]',
  '[role="listbox"]',
  "[data-keyboard-ignore]",
].join(",");

function shouldIgnoreTarget(target: EventTarget | null): boolean {
  return target instanceof Element && target.closest(IGNORED_TARGETS) !== null;
}

interface UseKeyboardOptions {
  commands: CommandRegistry;
  enabled: boolean;
}

export function useKeyboard({ commands, enabled }: UseKeyboardOptions) {
  useEffect(() => {
    if (!enabled) {
      return;
    }

    let pendingKeys: string[] = [];
    let lastKeyAt: number | null = null;

    function resetSequence() {
      pendingKeys = [];
      lastKeyAt = null;
    }

    function findMatches(keys: string[]) {
      return VIM_KEYBINDINGS.filter(
        (binding) =>
          keys.length <= binding.keys.length &&
          keys.every((key, index) => key === binding.keys[index]),
      );
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (
        event.defaultPrevented ||
        event.isComposing ||
        event.ctrlKey ||
        event.metaKey ||
        event.altKey ||
        shouldIgnoreTarget(event.target)
      ) {
        resetSequence();
        return;
      }

      if (event.key === "Escape" || event.key.length !== 1) {
        resetSequence();
        return;
      }

      const now = performance.now();

      if (lastKeyAt !== null && now - lastKeyAt > SEQUENCE_TIMEOUT) {
        resetSequence();
      }

      if (event.repeat && pendingKeys.length > 0) {
        return;
      }

      let candidate = [...pendingKeys, event.key];
      let matches = findMatches(candidate);

      if (matches.length === 0) {
        candidate = [event.key];
        matches = findMatches(candidate);
      }

      if (matches.length === 0) {
        resetSequence();
        return;
      }

      const exactMatch = matches.find((binding) => binding.keys.length === candidate.length);

      if (exactMatch) {
        const command = commands[exactMatch.command];

        resetSequence();

        if (command && command.enabled !== false) {
          event.preventDefault();
          command.execute();
        }

        return;
      }

      if (event.repeat) {
        return;
      }

      pendingKeys = candidate;
      lastKeyAt = now;

      event.preventDefault();
    }

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("blur", resetSequence);
    document.addEventListener("focusin", resetSequence);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("blur", resetSequence);
      document.removeEventListener("focusin", resetSequence);
    };
  }, [commands, enabled]);
}
