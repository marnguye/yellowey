import { useState } from "react";

import type { CalendarEvent } from "../../events/event.types";
import { copyEvent } from "../../events/utils/eventClipboard";
import type { EventClipboardItem } from "../../events/utils/eventClipboard";

export function useEventClipboard() {
  const [item, setItem] = useState<EventClipboardItem | null>(null);

  return { item, copy: (event: CalendarEvent) => setItem(copyEvent(event)) };
}
