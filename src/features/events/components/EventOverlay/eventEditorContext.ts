import { createContext } from "react";

import type { useEventEditor } from "../../hooks/useEventEditor";

export const EventEditorContext = createContext<ReturnType<typeof useEventEditor> | null>(null);
