import { AlertCircle, CheckCircle2, CloudOff, RefreshCw } from "lucide-react";

import type { CalendarAccount } from "../../../accounts/account.types";
import { useDateFormat } from "../../../../app/preferences/useDateFormat";
import { useTimeFormat } from "../../../../app/preferences/useTimeFormat";
import { formatLastSync, formatLastSyncTimestamp } from "../../utils/formatLastSync";

interface SettingsAccountsStatusProps {
  account: CalendarAccount;
  syncing: boolean;
  reconnecting: boolean;
  disconnecting: boolean;
}

export function SettingsAccountsStatus({
  account,
  syncing,
  reconnecting,
  disconnecting,
}: SettingsAccountsStatusProps) {
  const dateFormat = useDateFormat();
  const timeFormat = useTimeFormat();

  const lastSync = account.lastSyncedAt
    ? formatLastSync(account.lastSyncedAt, dateFormat, timeFormat)
    : null;

  const lastSyncTimestamp = account.lastSyncedAt
    ? formatLastSyncTimestamp(account.lastSyncedAt, dateFormat, timeFormat)
    : undefined;

  const operationLabel = reconnecting
    ? "Reconnecting…"
    : disconnecting
      ? "Disconnecting…"
      : syncing
        ? "Synchronizing…"
        : null;

  return (
    <div className="grid min-w-0 gap-1">
      <div className="flex min-w-0 items-center gap-1.5 text-xs">
        {account.status === "revoked" ? (
          <>
            <AlertCircle className="size-icon-sm shrink-0 text-warning" aria-hidden="true" />
            <span className="text-warning">Reconnect required</span>
          </>
        ) : account.status === "attention" ? (
          <>
            <AlertCircle className="size-icon-sm shrink-0 text-warning" aria-hidden="true" />
            <span className="text-warning">Needs attention</span>
          </>
        ) : account.status === "offline" ? (
          <>
            <CloudOff className="size-icon-sm shrink-0 text-secondary" aria-hidden="true" />
            <span className="text-secondary">Offline</span>
          </>
        ) : (
          <>
            <CheckCircle2 className="size-icon-sm shrink-0 text-success" aria-hidden="true" />
            <span className="text-success">Connected</span>
          </>
        )}
      </div>

      <p className="m-0 text-xs leading-normal text-secondary" title={lastSyncTimestamp}>
        {lastSync === "Unknown"
          ? "Last sync time unavailable"
          : lastSync
            ? `Last synced ${lastSync}`
            : "Not synchronized yet"}
      </p>

      {operationLabel && (
        <p className="m-0 flex min-w-0 items-center gap-1.5 text-xs text-secondary" role="status">
          <RefreshCw
            className="size-icon-sm shrink-0 motion-safe:animate-spin"
            aria-hidden="true"
          />
          <span>{operationLabel}</span>
        </p>
      )}

      {account.pendingCount > 0 && (
        <p className="m-0 text-xs text-secondary">
          {account.pendingCount} pending {account.pendingCount === 1 ? "change" : "changes"}
        </p>
      )}

      {account.conflictCount > 0 && (
        <p className="m-0 text-xs text-warning">
          {account.conflictCount} synchronization{" "}
          {account.conflictCount === 1 ? "conflict" : "conflicts"}
        </p>
      )}

      {account.syncError && (
        <p className="m-0 break-words text-xs leading-normal text-danger" role="alert">
          {account.syncError}
        </p>
      )}
    </div>
  );
}
