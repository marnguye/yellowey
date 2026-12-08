import { useRef, useState } from "react";
import { Search, X } from "lucide-react";

import { IconButton, Input } from "../../../../design-system/components";

import {
  COUNT_NOTE,
  getShortcutGroups,
  getShortcutModeLabel,
} from "../../../../app/keyboard/shortcutReference";

import { searchShortcutGroups } from "../../../../app/keyboard/shortcutSearch";
import { SidebarPanelHeader } from "../../../../app/layouts/SidebarPanelHeader";

import "./CalendarShortcutPanel.css";

const GROUPS = getShortcutGroups();

interface CalendarShortcutPanelProps {
  onBack: () => void;
}

export function CalendarShortcutPanel({ onBack }: CalendarShortcutPanelProps) {
  const [query, setQuery] = useState("");
  const searchRef = useRef<HTMLInputElement>(null);

  const groups = searchShortcutGroups(GROUPS, query);
  const searching = query.trim().length > 0;
  const resultCount = groups.reduce((count, group) => count + group.rows.length, 0);

  return (
    <section className="flex min-h-0 min-w-0 flex-1 flex-col" aria-label="Keyboard shortcuts">
      <SidebarPanelHeader title="Shortcuts" backLabel="Back to calendar" onBack={onBack} />

      <div className="shortcut-panel__search">
        <div className="shortcut-panel__search-control">
          <Search size={14} className="shrink-0 text-secondary" aria-hidden="true" />

          <Input
            ref={searchRef}
            type="search"
            className="shortcut-panel__search-input min-h-0 px-0 text-xs pointer-coarse:min-h-0 pointer-coarse:text-base"
            aria-label="Search shortcuts"
            placeholder="Search shortcuts..."
            autoComplete="off"
            spellCheck={false}
            data-keyboard-ignore
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => {
              if (
                event.key === "Escape" &&
                !event.nativeEvent.isComposing &&
                event.nativeEvent.keyCode !== 229
              ) {
                event.preventDefault();
                event.stopPropagation();
                if (query) setQuery("");
                else onBack();
              }
            }}
          />

          {query && (
            <IconButton
              icon={X}
              size="compact"
              className="shortcut-panel__search-clear"
              aria-label="Clear shortcut search"
              title="Clear shortcut search"
              onClick={() => {
                setQuery("");
                searchRef.current?.focus({ preventScroll: true });
              }}
            />
          )}
        </div>

        <span className="sr-only" role="status">
          {searching ? `${resultCount} matching shortcuts` : ""}
        </span>
      </div>

      <div className="shortcut-panel__body">
        {groups.length === 0 && (
          <div className="shortcut-panel__empty">
            <p>No matching shortcuts</p>
            <span>Try a different search.</span>
          </div>
        )}

        {groups.map((group) => (
          <section key={`${group.context}:${group.name}`} className="shortcut-panel__section">
            <h3 className="shortcut-panel__heading">{group.name}</h3>

            <dl className="shortcut-panel__list">
              {group.rows.map((row) => {
                const commandOnly = row.modes.length === 1 && row.modes[0] === "command";

                const modeLabel = getShortcutModeLabel(row.modes);

                return (
                  <div
                    key={`${row.keys}-${row.description}`}
                    className={commandOnly ? "shortcut-panel__command" : "shortcut-panel__row"}
                  >
                    <dt className="shortcut-panel__description">
                      {row.description}

                      {!commandOnly && modeLabel && (
                        <span className="shortcut-panel__mode">{modeLabel}</span>
                      )}
                    </dt>

                    <dd className="m-0 shrink-0">
                      <kbd className="shortcut-panel__key">{row.keys}</kbd>
                    </dd>
                  </div>
                );
              })}
            </dl>
          </section>
        ))}

        {!searching && <p className="shortcut-panel__note">{COUNT_NOTE}</p>}
      </div>
    </section>
  );
}
