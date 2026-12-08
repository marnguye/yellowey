import type { ReactNode } from "react";

import { MODE_LABELS } from "../../../../app/keyboard/shortcutReference";
import type { KeyboardContext, KeyboardMode } from "../../../../app/keyboard/keyboardEngine";

import { CalendarStatusBarHints } from "./CalendarStatusBarHints";

interface CalendarStatusBarProps {
  vimEnabled: boolean;
  context: KeyboardContext;
  mode: KeyboardMode;
  pending: string;
  eventFocus: boolean;
  commandLine: ReactNode;
  onToggleVim: () => void;
}

export function CalendarStatusBar({
  vimEnabled,
  context,
  mode,
  pending,
  eventFocus,
  commandLine,
  onToggleVim,
}: CalendarStatusBarProps) {
  const label = vimEnabled ? MODE_LABELS[mode] : "Vim off";
  const active = vimEnabled && mode !== "normal";
  const editing = context === "eventEditor";

  const contextLabel = editing ? "EDITOR" : eventFocus ? "EVENTS" : null;

  return (
    <>
      <button
        type="button"
        className="inline-flex min-h-5 shrink-0 cursor-pointer items-center rounded-sm border-0 bg-transparent px-2 font-mono text-xs font-medium text-secondary hover:bg-surface-hover hover:text-primary data-[active=true]:bg-accent-subtle data-[active=true]:text-primary"
        data-active={active}
        aria-pressed={vimEnabled}
        aria-label="Vim keyboard mode"
        title="Toggle Vim mode"
        onClick={onToggleVim}
      >
        {label}
      </button>

      {vimEnabled && contextLabel && (
        <span className="shrink-0 font-mono text-xs text-secondary">{contextLabel}</span>
      )}

      {vimEnabled && mode === "command" && !editing ? (
        commandLine
      ) : (
        <>
          <div className="min-w-0 flex-1" />

          {vimEnabled && (
            <>
              <span
                className="min-w-8 shrink-0 text-right font-mono text-xs font-medium text-primary"
                aria-hidden="true"
                data-keyboard-pending
              >
                {pending}
              </span>

              <CalendarStatusBarHints mode={mode} context={context} />
            </>
          )}
        </>
      )}
    </>
  );
}
