const TEXT_TARGETS = [
  "input",
  "textarea",
  "select",
  '[contenteditable]:not([contenteditable="false"])',
  '[role="textbox"]',
];

const BLOCKING_TARGETS = [
  '[role="dialog"]:not([data-keyboard-commands])',
  '[role="menu"]',
  '[role="listbox"]',
  "[data-keyboard-ignore]",
];

const VIM_TARGETS = [...TEXT_TARGETS, "a[href]", '[role="combobox"]', ...BLOCKING_TARGETS].join(
  ",",
);
const APPLICATION_TARGETS = [...TEXT_TARGETS, ...BLOCKING_TARGETS].join(",");
const ACTIVATABLE_TARGETS = 'button, [role="button"], [role="switch"], [role="checkbox"], summary';

export function isVimIgnoredTarget(target: EventTarget | null, token: string): boolean {
  return (
    target instanceof Element &&
    (target.closest(VIM_TARGETS) !== null ||
      (token === "Enter" && target.closest(ACTIVATABLE_TARGETS) !== null))
  );
}

export function isApplicationIgnoredTarget(target: EventTarget | null): boolean {
  return target instanceof Element && target.closest(APPLICATION_TARGETS) !== null;
}
