import { useState } from "react";
import type { SidebarPanel } from "../../../../app/layouts/useSidebarLayout";
import { SettingsPanel } from "../../../settings/SettingsPanel";
import { CalendarShortcutPanel } from "../CalendarShortcutPanel/CalendarShortcutPanel";
import { ChangelogPanel } from "../../../changelog/ChangelogPanel";
import { SettingsAccounts } from "../../../settings/components/SettingsAccounts/SettingsAccounts";
import { SidebarPanelHeader } from "../../../../app/layouts/SidebarPanelHeader";
import type { ConflictRepository } from "../../../accounts/conflictRepository";
import { SyncConflictsPanel } from "../../../accounts/SyncConflictsPanel";

interface CalendarPanelContentProps {
  panel: Exclude<SidebarPanel, "calendar">;
  onBack: () => void;
  onOpenPanel: (panel: Exclude<SidebarPanel, "calendar">) => void;
  conflictRepository?: ConflictRepository;
}

export function CalendarPanelContent({
  panel,
  onBack,
  onOpenPanel,
  conflictRepository,
}: CalendarPanelContentProps) {
  const [conflictAccountId, setConflictAccountId] = useState<string | undefined>();
  if (panel === "changelog") return <ChangelogPanel onBack={() => onOpenPanel("settings")} />;
  if (panel === "conflicts")
    return conflictRepository ? (
      <SyncConflictsPanel
        repository={conflictRepository}
        accountId={conflictAccountId}
        onBack={() => onOpenPanel("accounts")}
      />
    ) : (
      <section className="min-w-0 flex-1">
        <SidebarPanelHeader
          title="Synchronization issues"
          backLabel="Back to accounts"
          onBack={() => onOpenPanel("accounts")}
        />
        <p className="text-xs text-secondary">
          Synchronization issues are unavailable in this build.
        </p>
      </section>
    );
  if (panel === "accounts") {
    return (
      <section className="flex min-h-0 min-w-0 flex-1 flex-col" aria-label="Accounts">
        <SidebarPanelHeader
          title="Accounts"
          backLabel="Back to settings"
          onBack={() => onOpenPanel("settings")}
        />
        <div className="settings-panel__body">
          <SettingsAccounts
            onReviewConflicts={(id) => {
              setConflictAccountId(id);
              onOpenPanel("conflicts");
            }}
          />
        </div>
      </section>
    );
  }
  return panel === "settings" ? (
    <SettingsPanel
      onBack={onBack}
      onOpenShortcuts={() => onOpenPanel("shortcuts")}
      onOpenChangelog={() => onOpenPanel("changelog")}
      onOpenAccounts={() => onOpenPanel("accounts")}
    />
  ) : (
    <CalendarShortcutPanel onBack={onBack} />
  );
}
