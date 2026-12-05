import { useSyncExternalStore } from "react";

const QUERY = "(width <= 768px), (height <= 500px)";

function subscribe(onChange: () => void) {
  const media = window.matchMedia?.(QUERY);

  media?.addEventListener("change", onChange);

  return () => media?.removeEventListener("change", onChange);
}

export function useCompactLayout(): boolean {
  return useSyncExternalStore(subscribe, () => window.matchMedia?.(QUERY).matches ?? false);
}
