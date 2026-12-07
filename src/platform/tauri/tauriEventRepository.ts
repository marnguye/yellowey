import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";

import type { CalendarEvent } from "../../features/events/event.types";
import type { EventRepository } from "../../features/events/repositories/eventRepository";

function toError(error: unknown): never {
  throw new Error(
    typeof error === "object" && error !== null && "message" in error
      ? String(error.message)
      : "Unable to access the event database.",
  );
}

function call<T>(command: string, args?: Record<string, unknown>): Promise<T> {
  return invoke<T>(command, args).catch(toError);
}

export const tauriEventRepository: EventRepository = {
  subscribe: (onChange) => listen<void>("yellowey://calendar-data-changed", () => onChange()),
  list: () => call<CalendarEvent[]>("list_events"),
  create: (input) => call<CalendarEvent>("create_event", { input }),
  update: (id, input) => call<CalendarEvent>("update_event", { id, input }),
  delete: (id) => call<void>("delete_event", { id }),
};
