import { invoke, isTauri } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";

import type { CalendarAccount, GoogleSetupStatus } from "../../features/accounts/account.types";
import type { AccountRepository } from "../../features/accounts/accountRepository";
import { toNativeIpcError } from "./nativeIpcError";

function invokeAccount<T>(
  command: string,
  args: Record<string, unknown> | undefined,
  fallback: string,
) {
  return invoke<T>(command, args).catch((reason: unknown) => {
    throw toNativeIpcError(reason, fallback);
  });
}

export const tauriAccountRepository: AccountRepository = {
  list: () =>
    isTauri()
      ? invokeAccount<CalendarAccount[]>("list_accounts", undefined, "Unable to load accounts.")
      : Promise.resolve([]),

  setupStatus: () =>
    isTauri()
      ? invokeAccount<GoogleSetupStatus>(
          "google_setup_status",
          undefined,
          "Unable to check Google Calendar availability.",
        )
      : Promise.resolve({
          configured: false,
          message: "Google Calendar is unavailable in this build.",
        }),

  connectGoogle: () =>
    invokeAccount("connect_google", undefined, "Unable to connect Google account."),

  reconnect: (id) =>
    invokeAccount("reconnect_google", { accountId: id }, "Unable to reconnect this account."),

  cancelGoogle: () =>
    isTauri()
      ? invokeAccount("cancel_google_authorization", undefined, "Unable to cancel authorization.")
      : Promise.resolve(),

  disconnect: (id) =>
    invokeAccount("disconnect_account", { id }, "Unable to disconnect this account."),

  synchronize: (id) =>
    invokeAccount(
      "synchronize_account",
      { accountId: id },
      "Unable to synchronize Google Calendar.",
    ),

  subscribe: (onChange) =>
    isTauri()
      ? listen("yellowey://sync-status-changed", () => onChange()).catch((reason: unknown) => {
          throw toNativeIpcError(reason, "Unable to subscribe to account status updates.");
        })
      : Promise.resolve(() => undefined),
};
