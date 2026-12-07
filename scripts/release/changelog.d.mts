export interface ParsedEntry {
  type: "Added" | "Improved" | "Fixed" | "Removed" | "Security";
  description: string;
}
export interface ParsedRelease {
  version: string;
  date: string | null;
  entries: ParsedEntry[];
}
export function isIsoDate(value: string): boolean;
export function isStableVersion(value: string): boolean;
export function parseChangelog(source: string): {
  unreleased: ParsedEntry[];
  releases: ParsedRelease[];
};
export function releaseNotes(changelog: ReturnType<typeof parseChangelog>, version: string): string;
export function serializeEntry(entry: ParsedEntry): string;
