import { isTauri } from "@tauri-apps/api/core";

export function isNativeMacOS(): boolean {
  if (!isTauri() || typeof navigator === "undefined") {
    return false;
  }

  return /Macintosh|MacIntel/i.test(navigator.userAgent) && navigator.maxTouchPoints === 0;
}
