import type { UpdateProgress, UpdateState } from "../../app/updates/update.types";

export function getUpdatePercentage(progress: UpdateProgress): number | null {
  if (
    progress.type !== "determinate" ||
    progress.total <= 0 ||
    !Number.isFinite(progress.total) ||
    !Number.isFinite(progress.downloaded)
  ) {
    return null;
  }

  return Math.max(0, Math.min(100, Math.round((progress.downloaded / progress.total) * 100)));
}

export function getUpdateStatusLabel(state: UpdateState): string {
  switch (state.status) {
    case "idle":
      return "Check for updates";

    case "checking":
      return "Checking for updates…";

    case "upToDate":
      return "You're up to date";

    case "available":
      return `Version ${state.update.version} available`;

    case "downloading": {
      const percentage = getUpdatePercentage(state.progress);

      return percentage === null ? "Downloading update…" : `Downloading… ${percentage}%`;
    }

    case "ready":
      return "Update downloaded";

    case "installing":
      return "Installing update…";

    case "installed":
      return "Update installed";

    case "error":
      return state.message;
  }
}
