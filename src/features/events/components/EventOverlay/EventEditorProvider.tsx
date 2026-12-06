import type { ReactNode } from "react";

import { useEventEditor } from "../../hooks/useEventEditor";
import { EventEditorContext } from "./eventEditorContext";

type EventEditorProviderProps = Parameters<typeof useEventEditor>[0] & { children: ReactNode };

export function EventEditorProvider({ children, ...options }: EventEditorProviderProps) {
  const editor = useEventEditor(options);

  return <EventEditorContext.Provider value={editor}>{children}</EventEditorContext.Provider>;
}
