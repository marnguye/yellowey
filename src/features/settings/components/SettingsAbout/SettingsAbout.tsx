import { useEffect, useState } from "react";
import type { MouseEvent } from "react";
import { ArrowUpRight } from "lucide-react";

import { getAppInfo } from "../../../../platform/tauri/appInfo";
import type { AppInfo } from "../../../../platform/tauri/appInfo";
import { REPOSITORY_URL, openRepository } from "../../../../platform/tauri/repository";
import { SettingsSection } from "../SettingsSection";

export function SettingsAbout({ onOpenChangelog }: { onOpenChangelog: () => void }) {
  const [info, setInfo] = useState<AppInfo | null>(null);

  useEffect(() => {
    let active = true;

    getAppInfo().then(
      (next) => {
        if (active) {
          setInfo(next);
        }
      },
      () => undefined,
    );

    return () => {
      active = false;
    };
  }, []);

  async function handleClick(event: MouseEvent<HTMLAnchorElement>) {
    event.preventDefault();

    if (!(await openRepository())) {
      window.open(REPOSITORY_URL, "_blank", "noopener,noreferrer");
    }
  }

  return (
    <SettingsSection title="About">
      <div className="grid gap-1">
        <p className="m-0 text-sm font-medium text-primary">Yellowey</p>

        {info?.version && (
          <p className="m-0 text-xs tabular-nums text-secondary">Version {info.version}</p>
        )}
      </div>

      <a
        className="settings-action no-underline"
        href={REPOSITORY_URL}
        target="_blank"
        rel="noreferrer noopener"
        onClick={(event) => void handleClick(event)}
      >
        <span>GitHub repository</span>

        <ArrowUpRight className="size-icon-sm shrink-0 text-secondary" aria-hidden="true" />
      </a>

      <button
        id="settings-changelog-action"
        type="button"
        className="settings-action"
        onClick={onOpenChangelog}
      >
        <span>Changelog</span>
        <span className="text-secondary" aria-hidden="true">
          ›
        </span>
      </button>
    </SettingsSection>
  );
}
