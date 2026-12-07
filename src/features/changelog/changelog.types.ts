export type ChangeType = "Added" | "Improved" | "Fixed" | "Removed" | "Security";

export interface ChangelogEntry {
  type: ChangeType;
  description: string;
}

export interface ChangelogRelease {
  version: string;
  date: string | null;
  entries: readonly ChangelogEntry[];
}
