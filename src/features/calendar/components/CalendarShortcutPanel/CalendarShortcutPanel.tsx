import { COUNT_NOTE, getShortcutGroups } from "../../../../app/keyboard/shortcutReference";
import { SidebarPanelHeader } from "../../../../app/layouts/SidebarPanelHeader";
import { COMMAND_LINE_ENTRIES } from "../../utils/calendarCommandLine";

import "./CalendarShortcutPanel.css";

const GROUPS = getShortcutGroups();

interface CalendarShortcutPanelProps {
  onBack: () => void;
}

export function CalendarShortcutPanel({ onBack }: CalendarShortcutPanelProps) {
  return (
    <section className="flex min-h-0 min-w-0 flex-1 flex-col" aria-label="Keyboard shortcuts">
      <SidebarPanelHeader title="Shortcuts" backLabel="Back to calendar" onBack={onBack} />

      <div className="shortcut-panel__body">
        {GROUPS.map((group) => (
          <section key={group.name} className="shortcut-panel__section">
            <h3 className="shortcut-panel__heading">{group.name}</h3>

            <dl className="shortcut-panel__list">
              {group.rows.map((row) => {
                const visualOnly =
                  !row.modes.includes("normal") &&
                  (row.modes.includes("visual") || row.modes.includes("visualLine"));

                return (
                  <div key={`${row.keys}-${row.description}`} className="shortcut-panel__row">
                    <dt className="shortcut-panel__description">
                      {row.description}

                      {visualOnly && <span className="shortcut-panel__mode">Visual selection</span>}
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

        <section className="shortcut-panel__section">
          <h3 className="shortcut-panel__heading">Command line</h3>

          <dl className="shortcut-panel__list">
            {COMMAND_LINE_ENTRIES.map((entry) => (
              <div key={entry.name} className="shortcut-panel__command">
                <dt>
                  <kbd className="shortcut-panel__key">:{entry.usage}</kbd>
                </dt>

                <dd className="m-0 text-xs text-secondary">{entry.description}</dd>
              </div>
            ))}
          </dl>
        </section>

        <p className="shortcut-panel__note">{COUNT_NOTE}</p>
      </div>
    </section>
  );
}
