import { useCallback, useEffect, useRef, useState } from "react";

import type {
  AccountOperation,
  CalendarAccount,
  CalendarSyncReport,
  GoogleSetupStatus,
} from "../account.types";
import type { AccountRepository } from "../accountRepository";

function errorMessage(reason: unknown, fallback: string): string {
  return reason instanceof Error ? reason.message : fallback;
}

export function useCalendarAccounts(repository: AccountRepository) {
  const [accounts, setAccounts] = useState<CalendarAccount[]>([]);
  const [setup, setSetup] = useState<GoogleSetupStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [operation, setOperation] = useState<AccountOperation | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [subscriptionError, setSubscriptionError] = useState<string | null>(null);
  const [operationError, setOperationError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [canceling, setCanceling] = useState(false);

  const active = useRef(false);
  const requestId = useRef(0);
  const operationRef = useRef<AccountOperation | null>(null);
  const cancelingRef = useRef(false);
  const refreshPromise = useRef<Promise<void> | null>(null);
  const refreshPending = useRef(false);

  const refresh = useCallback(async () => {
    refreshPending.current = true;
    if (refreshPromise.current) return refreshPromise.current;

    const request = async () => {
      while (refreshPending.current && active.current) {
        refreshPending.current = false;
        const id = ++requestId.current;
        try {
          const [nextAccounts, nextSetup] = await Promise.all([
            repository.list(),
            repository.setupStatus(),
          ]);
          if (!active.current || id !== requestId.current) continue;
          setAccounts(nextAccounts);
          setSetup(nextSetup);
          setLoadError(null);
        } catch (reason) {
          if (active.current && id === requestId.current) {
            setLoadError(errorMessage(reason, "Unable to load account settings."));
          }
        } finally {
          if (active.current && id === requestId.current) setLoading(false);
        }
      }
    };

    const pending = request().finally(() => {
      if (refreshPromise.current === pending) refreshPromise.current = null;
    });
    refreshPromise.current = pending;
    return pending;
  }, [repository]);

  useEffect(() => {
    active.current = true;

    let disposed = false;
    let unlisten: (() => void) | undefined;

    void (async () => {
      try {
        const cleanup = await repository.subscribe(() => {
          if (!disposed) void refresh();
        });
        if (disposed) cleanup();
        else unlisten = cleanup;
      } catch {
        if (!disposed) setSubscriptionError("Live account status refresh is unavailable.");
      } finally {
        if (!disposed) void refresh();
      }
    })();

    return () => {
      disposed = true;
      active.current = false;
      invalidateRequest(requestId);
      refreshPending.current = false;
      unlisten?.();
    };
  }, [repository, refresh]);

  async function runOperation(
    next: AccountOperation,
    task: () => Promise<void | boolean>,
    fallback: string,
  ): Promise<boolean> {
    if (operationRef.current) return false;

    operationRef.current = next;
    setOperation(next);
    setOperationError(null);
    setNotice(null);

    try {
      return (await task()) !== false;
    } catch (reason) {
      setOperationError(errorMessage(reason, fallback));
      return false;
    } finally {
      try {
        if (active.current) {
          await refresh();
        }
      } finally {
        operationRef.current = null;

        if (active.current) {
          setOperation(null);
        }
      }
    }
  }

  function connect() {
    return runOperation(
      { kind: "connect" },
      async () => {
        await repository.connectGoogle();
      },
      "Unable to connect Google account.",
    );
  }

  function reconnect(accountId: string) {
    return runOperation(
      { kind: "reconnect", accountId },
      async () => {
        await repository.reconnect(accountId);
      },
      "Unable to reconnect this Google account.",
    );
  }

  async function cancel() {
    if (operationRef.current?.kind !== "connect" && operationRef.current?.kind !== "reconnect") {
      return;
    }
    if (cancelingRef.current) return;
    cancelingRef.current = true;
    setCanceling(true);
    try {
      await repository.cancelGoogle();
      setNotice("Authorization cancellation requested.");
    } catch (reason) {
      setOperationError(errorMessage(reason, "Unable to cancel authorization."));
    } finally {
      cancelingRef.current = false;
      if (active.current) setCanceling(false);
    }
  }

  function synchronize(accountId: string) {
    return runOperation(
      { kind: "sync", accountId },
      async () => {
        const report: CalendarSyncReport = await repository.synchronize(accountId);
        if (report.outcome === "failed") {
          setOperationError("Synchronization failed. Check this account's status and try again.");
          return false;
        }
        if (report.outcome === "partiallySuccessful") {
          setNotice("Some calendars could not synchronize.");
        } else if (report.outcome === "deferred" || report.outcome === "coalesced") {
          setNotice("Synchronization queued.");
        }
      },
      "Unable to synchronize Google Calendar.",
    );
  }

  function disconnect(accountId: string) {
    return runOperation(
      { kind: "disconnect", accountId },
      async () => {
        const revoked = await repository.disconnect(accountId);

        if (!revoked) {
          setNotice("Google revocation could not be confirmed on other installations.");
        }
      },
      "Resolve pending changes or conflicts before disconnecting this account.",
    );
  }

  return {
    accounts,
    setup,
    loading,
    loadError,
    subscriptionError,
    operationError,
    operation,
    canceling,
    notice,
    refresh,
    connect,
    reconnect,
    cancel,
    synchronize,
    disconnect,
  };
}

function invalidateRequest(requestId: { current: number }) {
  requestId.current++;
}
