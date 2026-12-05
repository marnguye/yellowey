interface CalendarStatusBarProps {
  vimEnabled: boolean;
  editing: boolean;
  onToggleVim: () => void;
}

export function CalendarStatusBar({ vimEnabled, editing, onToggleVim }: CalendarStatusBarProps) {
  return (
    <>
      <button
        type="button"
        className="inline-flex min-h-6 cursor-pointer items-center rounded-sm border-0 bg-transparent px-2 font-mono text-xs text-secondary hover:bg-surface-hover hover:text-primary"
        aria-pressed={vimEnabled}
        aria-label="Vim keyboard mode"
        onClick={onToggleVim}
      >
        {!vimEnabled ? "Vim off" : editing ? "Insert" : "Normal"}
      </button>

      {vimEnabled && !editing && (
        <span className="whitespace-nowrap font-mono text-xs text-tertiary">
          h j k l · H L · d 2–6 w m · a · e · x · t
        </span>
      )}
    </>
  );
}
