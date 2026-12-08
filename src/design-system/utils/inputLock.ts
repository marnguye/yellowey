import type { ClipboardEvent, DragEvent, FormEvent } from "react";

type EditableElement = HTMLInputElement | HTMLTextAreaElement;

export function getInputLockProps(locked: boolean) {
  return {
    "aria-readonly": locked || undefined,

    onBeforeInput: (event: FormEvent<EditableElement>) => {
      if (locked) event.preventDefault();
    },

    onPaste: (event: ClipboardEvent<EditableElement>) => {
      if (locked) event.preventDefault();
    },

    onCut: (event: ClipboardEvent<EditableElement>) => {
      if (locked) event.preventDefault();
    },

    onDrop: (event: DragEvent<EditableElement>) => {
      if (locked) event.preventDefault();
    },
  };
}
