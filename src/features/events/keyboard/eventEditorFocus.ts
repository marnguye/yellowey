import type { EventEditorField } from "./eventEditorNavigation";

const CONTROL_SELECTOR = 'input:not([type="hidden"]), textarea, button, select, [role="combobox"]';

export function getEditorFields(form: HTMLFormElement) {
  const fields = new Map<EventEditorField, HTMLElement>();

  const containers = form.querySelectorAll<HTMLElement>("[data-editor-field]");

  for (const container of containers) {
    const id = container.dataset.editorField as EventEditorField;

    const control = container.matches(CONTROL_SELECTOR)
      ? container
      : container.querySelector<HTMLElement>(CONTROL_SELECTOR);

    if (
      !control ||
      control.matches(':disabled, [aria-disabled="true"]') ||
      control.closest('[hidden], [inert], [aria-hidden="true"]') ||
      control.getClientRects().length === 0
    ) {
      continue;
    }

    fields.set(id, control);
  }

  return fields;
}

export function getFocusedEditorField(
  fields: ReadonlyMap<EventEditorField, HTMLElement>,
): EventEditorField | null {
  const active = document.activeElement;

  for (const [id, control] of fields) {
    if (control === active) {
      return id;
    }
  }

  return null;
}

export function focusEditorField(element: HTMLElement) {
  element.focus({ preventScroll: true });

  element.scrollIntoView?.({
    block: "nearest",
    inline: "nearest",
  });
}

export function isEditorTextControl(
  element: HTMLElement,
): element is HTMLInputElement | HTMLTextAreaElement {
  return (
    element instanceof HTMLTextAreaElement ||
    (element instanceof HTMLInputElement && element.type === "text")
  );
}

export function isEditorPicker(element: HTMLElement): boolean {
  return (
    element.getAttribute("aria-haspopup") === "dialog" ||
    element.getAttribute("aria-haspopup") === "listbox"
  );
}

export function moveCaretToEnd(element: HTMLInputElement | HTMLTextAreaElement) {
  const end = element.value.length;

  element.setSelectionRange(end, end);
}
