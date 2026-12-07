import { Button, Dialog } from "../../../../design-system/components";

interface SettingsAccountsDisconnectDialogProps {
  open: boolean;
  busy: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
}

export function SettingsAccountsDisconnectDialog({
  open,
  busy,
  onOpenChange,
  onConfirm,
}: SettingsAccountsDisconnectDialogProps) {
  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!busy) onOpenChange(nextOpen);
      }}
      title="Disconnect Google account?"
      description="Yellowey will remove this account and its downloaded calendar data from this Mac. Your Google calendars and events won't be deleted. Revoking Google access may affect other Yellowey installations."
      showCloseButton={false}
    >
      <div className="flex justify-end gap-2">
        <Button variant="quiet" disabled={busy} onClick={() => onOpenChange(false)}>
          Cancel
        </Button>
        <Button variant="danger" disabled={busy} onClick={onConfirm}>
          {busy ? "Disconnecting…" : "Disconnect"}
        </Button>
      </div>
    </Dialog>
  );
}
