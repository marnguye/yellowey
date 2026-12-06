import { useEffect, useId, useRef, useState } from "react";
import type { KeyboardEvent } from "react";

import { parseCommandLine, suggestCommands } from "../../utils/calendarCommandLine";
import type { CommandLineAction } from "../../utils/calendarCommandLine";

import "./CalendarCommandLine.css";

interface CalendarCommandLineProps {
  onExecute: (action: CommandLineAction) => void;
  onCancel: () => void;
}

export function CalendarCommandLine({ onExecute, onCancel }: CalendarCommandLineProps) {
  const id = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const activeRef = useRef<HTMLLIElement>(null);

  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [active, setActive] = useState(0);

  const suggestions = suggestCommands(value);
  const current = suggestions[Math.min(active, suggestions.length - 1)];
  const hasSuggestions = suggestions.length > 0;
  const listId = `${id}-list`;

  useEffect(() => {
    activeRef.current?.scrollIntoView?.({
      block: "nearest",
      inline: "nearest",
    });
  }, [active, current?.name]);

  function complete(name: string) {
    setValue(`${name} `);
    setError(null);
    setActive(0);
    inputRef.current?.focus();
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.nativeEvent.isComposing) {
      return;
    }

    if (event.key === "Escape") {
      event.preventDefault();
      onCancel();
      return;
    }

    if (event.key === "Tab" && current) {
      event.preventDefault();
      complete(current.name);
      return;
    }

    if (hasSuggestions && (event.key === "ArrowDown" || event.key === "ArrowUp")) {
      event.preventDefault();

      const step = event.key === "ArrowDown" ? 1 : -1;

      setActive((index) => (index + step + suggestions.length) % suggestions.length);

      return;
    }

    if (event.key === "Enter") {
      event.preventDefault();

      const result = parseCommandLine(value);

      if (result.ok) {
        onExecute(result.action);
      } else {
        setError(result.message);
      }
    }
  }

  return (
    <div className="calendar-command-line">
      <span className="calendar-command-line__prefix" aria-hidden="true">
        :
      </span>

      <input
        ref={inputRef}
        autoFocus
        className="calendar-command-line__input"
        placeholder="Type a command"
        aria-label="Command"
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={hasSuggestions}
        aria-controls={hasSuggestions ? listId : undefined}
        aria-activedescendant={current ? `${id}-${current.name}` : undefined}
        aria-invalid={error !== null}
        aria-describedby={error ? `${id}-error` : undefined}
        autoComplete="off"
        autoCapitalize="off"
        spellCheck={false}
        value={value}
        onChange={(event) => {
          setValue(event.target.value);
          setError(null);
          setActive(0);
        }}
        onKeyDown={handleKeyDown}
      />

      {error && (
        <span id={`${id}-error`} role="status" className="calendar-command-line__error">
          {error}
        </span>
      )}

      {hasSuggestions && (
        <div className="calendar-command-line__popup ds-popover ds-overlay-enter">
          <ul
            id={listId}
            role="listbox"
            aria-label="Commands"
            className="calendar-command-line__list"
          >
            {suggestions.map((entry) => {
              const selected = entry === current;

              return (
                <li
                  key={entry.name}
                  ref={selected ? activeRef : undefined}
                  id={`${id}-${entry.name}`}
                  role="option"
                  aria-selected={selected}
                  className="calendar-command-line__option"
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => complete(entry.name)}
                >
                  <span className="calendar-command-line__usage">{entry.usage}</span>

                  <span className="calendar-command-line__description">{entry.description}</span>
                </li>
              );
            })}
          </ul>

          <div className="calendar-command-line__footer" aria-hidden="true">
            <span>
              <kbd>↑ ↓</kbd> Navigate
            </span>

            <span>
              <kbd>Tab</kbd> Complete
            </span>

            <span>
              <kbd>Esc</kbd> Close
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
