import type { OpenEventOverlayState } from "../../eventOverlay.types";

export function eventEditorLabel(mode: "create" | "edit") {
  return mode === "create" ? "New event" : "Edit event";
}

export function eventOverlayLabel(mode: OpenEventOverlayState["mode"]) {
  return mode === "details" ? "Event details" : eventEditorLabel(mode);
}
