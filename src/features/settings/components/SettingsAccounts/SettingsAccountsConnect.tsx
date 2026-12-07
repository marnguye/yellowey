import { Plus } from "lucide-react";

import type { AccountOperation } from "../../../accounts/account.types";
import type { GoogleSetupStatus } from "../../../accounts/account.types";
import { Button } from "../../../../design-system/components";

interface SettingsAccountsConnectProps {
  setup: GoogleSetupStatus | null;
  loading: boolean;
  operation: AccountOperation | null;
  canceling: boolean;
  onConnect: () => void;
  onCancel: () => void;
}

export function SettingsAccountsConnect({
  setup,
  loading,
  operation,
  canceling,
  onConnect,
  onCancel,
}: SettingsAccountsConnectProps) {
  const authorizing = operation?.kind === "connect" || operation?.kind === "reconnect";

  if (loading && !setup) {
    return (
      <p className="m-0 py-2 text-xs text-secondary" role="status">
        Checking Google Calendar availability…
      </p>
    );
  }

  if (!setup?.configured) {
    return (
      <p className="m-0 py-2 text-xs text-secondary">
        Google Calendar is unavailable in this build.
      </p>
    );
  }

  return (
    <div className="flex min-w-0 flex-wrap items-center gap-2 py-1">
      <Button
        size="compact"
        variant="quiet"
        className="!justify-start !px-0"
        disabled={operation !== null}
        onClick={onConnect}
      >
        <Plus className="size-icon-md" aria-hidden="true" />

        {authorizing ? "Waiting for Google…" : "Add account"}
      </Button>
      {authorizing && (
        <Button size="compact" variant="quiet" disabled={canceling} onClick={onCancel}>
          {canceling ? "Canceling…" : "Cancel"}
        </Button>
      )}
    </div>
  );
}
