export interface PrepareReleaseResult {
  version: string;
  date: string;
  files: string[];
}
export function prepareRelease(options: {
  root: string;
  part: "patch" | "minor" | "major";
  date?: string;
  dryRun?: boolean;
  runChecks?: boolean | (() => { status?: number; error?: Error } | void);
}): PrepareReleaseResult;
