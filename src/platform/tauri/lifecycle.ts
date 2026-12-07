import { invoke } from "@tauri-apps/api/core";

export function acknowledgeNativeQuit(): Promise<void> {
  return invoke("acknowledge_native_quit");
}

export function quitApplication(): Promise<void> {
  return invoke("quit_application");
}

export function restartApplication(): Promise<void> {
  return invoke("restart_application");
}
