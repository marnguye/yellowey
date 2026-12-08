import { getStatusBarHints } from "../../../../app/keyboard/shortcutReference";
import type { KeyboardContext, KeyboardMode } from "../../../../app/keyboard/keyboardEngine";

interface CalendarStatusBarHintsProps {
  mode: KeyboardMode;
  context: KeyboardContext;
}

export function CalendarStatusBarHints({ mode, context }: CalendarStatusBarHintsProps) {
  const hints = getStatusBarHints(mode, context);

  if (hints.length === 0) {
    return null;
  }

  return (
    <div className="hidden min-w-0 items-center gap-4 overflow-hidden whitespace-nowrap min-[769px]:flex">
      {hints.map(({ keys, description }) => (
        <span key={keys} className="inline-flex shrink-0 items-center gap-1.5 text-xs">
          <kbd className="font-mono font-medium text-primary">{keys}</kbd>

          <span className="text-secondary">{description}</span>
        </span>
      ))}
    </div>
  );
}
