const REQUIRED_PLATFORMS = ["darwin-aarch64", "darwin-x86_64"];

const OPTIONAL_PLATFORMS = [
  "darwin-universal",
  "darwin-aarch64-app",
  "darwin-x86_64-app",
  "darwin-universal-app",
];

export function assertReleaseMetadata({ release, metadata, tag, version, notes }) {
  if (release.draft !== true || release.tag_name !== tag || release.body?.trim() !== notes.trim()) {
    throw new Error("Draft release body does not match changelog entries.");
  }

  if (metadata.version !== version || metadata.notes?.trim() !== notes.trim()) {
    throw new Error("Updater metadata does not match release version and changelog entries.");
  }
}

export function assertMacOSUpdaterPlatforms({
  metadata,
  repository,
  tag,
  archiveName,
  archiveAssetId,
  signature,
  apiUrl = "https://api.github.com",
}) {
  if (!Number.isSafeInteger(archiveAssetId) || archiveAssetId <= 0) {
    throw new Error("Invalid updater archive asset ID.");
  }

  if (typeof signature !== "string" || signature.trim() === "") {
    throw new Error("Updater archive signature is missing.");
  }

  const api = apiUrl.replace(/\/$/, "");

  const allowedUrls = new Set([
    `${api}/repos/${repository}/releases/assets/${archiveAssetId}`,
    `https://github.com/${repository}/releases/download/${tag}/${archiveName}`,
  ]);

  for (const platform of REQUIRED_PLATFORMS) {
    if (!metadata.platforms?.[platform]) {
      throw new Error(`Missing updater platform: ${platform}.`);
    }
  }

  for (const platform of [...REQUIRED_PLATFORMS, ...OPTIONAL_PLATFORMS]) {
    const entry = metadata.platforms?.[platform];

    if (!entry) continue;

    if (!allowedUrls.has(entry.url)) {
      throw new Error(`Invalid updater URL for ${platform}.`);
    }

    if (
      typeof entry.signature !== "string" ||
      entry.signature.trim() === "" ||
      entry.signature.trim() !== signature.trim()
    ) {
      throw new Error(`Invalid updater signature for ${platform}.`);
    }
  }
}
