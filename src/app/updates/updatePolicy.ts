export type UpdateKind = "patch" | "minor" | "major";
export type UpdatePlatform = "macos" | "ios" | "android" | "other";

interface Version {
  major: number;
  minor: number;
  patch: number;
}

const STABLE_VERSION = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;

function parseVersion(value: string): Version | null {
  const match = STABLE_VERSION.exec(value);

  if (!match) {
    return null;
  }

  const major = Number(match[1]);
  const minor = Number(match[2]);
  const patch = Number(match[3]);

  if (![major, minor, patch].every(Number.isSafeInteger)) {
    return null;
  }

  return { major, minor, patch };
}

export function classifyUpdate(currentVersion: string, nextVersion: string): UpdateKind | null {
  const current = parseVersion(currentVersion);
  const next = parseVersion(nextVersion);

  if (!current || !next) {
    return null;
  }

  if (next.major !== current.major) {
    return next.major > current.major ? "major" : null;
  }

  if (next.minor !== current.minor) {
    return next.minor > current.minor ? "minor" : null;
  }

  return next.patch > current.patch ? "patch" : null;
}

export function shouldDownloadAutomatically(
  kind: UpdateKind,
  automaticPatchUpdates: boolean,
): boolean {
  return kind === "patch" && automaticPatchUpdates;
}

export function supportsAutomaticUpdates(
  production: boolean,
  native: boolean,
  platform: UpdatePlatform,
): boolean {
  return production && native && platform === "macos";
}
