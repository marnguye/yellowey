export interface PrepareReleaseResult {
  version: string;
  files: string[];
}
export function prepareRelease(options: {
  root: string;
  part: "patch" | "minor" | "major";
  dryRun?: boolean;
  runChecks?: boolean | (() => { status?: number; error?: Error } | void);
}): PrepareReleaseResult;
