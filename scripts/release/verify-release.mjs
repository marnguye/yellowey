import { assertMacOSUpdaterPlatforms, assertReleaseMetadata } from "./updaterMetadata.mjs";

const {
  GITHUB_TOKEN,
  GITHUB_REPOSITORY,
  GITHUB_API_URL = "https://api.github.com",
  RELEASE_ID,
  RELEASE_TAG,
  EXPECTED_NOTES,
  EXPECTED_VERSION,
} = process.env;

if (
  !GITHUB_TOKEN ||
  !GITHUB_REPOSITORY ||
  !RELEASE_ID ||
  !RELEASE_TAG ||
  !EXPECTED_NOTES ||
  !EXPECTED_VERSION
) {
  throw new Error("Missing release verification input.");
}

const releaseId = Number(RELEASE_ID);

if (!/^[1-9]\d*$/.test(RELEASE_ID) || !Number.isSafeInteger(releaseId)) {
  throw new Error("Invalid release ID.");
}

const api = GITHUB_API_URL.replace(/\/$/, "");
const repositoryApi = `${api}/repos/${GITHUB_REPOSITORY}`;

async function request(path, accept = "application/vnd.github+json") {
  const response = await fetch(`${repositoryApi}${path}`, {
    headers: {
      authorization: `Bearer ${GITHUB_TOKEN}`,
      accept,
      "x-github-api-version": "2022-11-28",
    },
    signal: AbortSignal.timeout(30_000),
  });

  if (!response.ok) {
    throw new Error(`GitHub release verification failed (${response.status}): ${path}`);
  }

  return response;
}

function requireAsset(release, name) {
  const asset = release.assets?.find((item) => item.name === name);

  if (
    !asset ||
    !Number.isSafeInteger(asset.id) ||
    asset.id <= 0 ||
    asset.state !== "uploaded" ||
    !Number.isFinite(asset.size) ||
    asset.size <= 0
  ) {
    throw new Error(`Draft release is missing a valid asset: ${name}`);
  }

  return asset;
}

const releaseResponse = await request(`/releases/${releaseId}`);
const release = await releaseResponse.json();

if (release.id !== releaseId || release.draft !== true || release.tag_name !== RELEASE_TAG) {
  throw new Error("Unexpected draft release identity.");
}

const archiveName = `yellowey_${EXPECTED_VERSION}_universal.app.tar.gz`;

const requiredAssets = [
  `yellowey_${EXPECTED_VERSION}_universal.dmg`,
  archiveName,
  `${archiveName}.sig`,
  "latest.json",
];

for (const name of requiredAssets) {
  requireAsset(release, name);
  console.log(`Verified uploaded asset: ${name}`);
}

const metadataAsset = requireAsset(release, "latest.json");

const metadataResponse = await request(
  `/releases/assets/${metadataAsset.id}`,
  "application/octet-stream",
);

const metadata = await metadataResponse.json();

assertReleaseMetadata({
  release,
  metadata,
  tag: RELEASE_TAG,
  version: EXPECTED_VERSION,
  notes: EXPECTED_NOTES,
});

const signatureAsset = requireAsset(release, `${archiveName}.sig`);

const signatureResponse = await request(
  `/releases/assets/${signatureAsset.id}`,
  "application/octet-stream",
);

const signature = await signatureResponse.text();

const archiveAsset = requireAsset(release, archiveName);

assertMacOSUpdaterPlatforms({
  metadata,
  repository: GITHUB_REPOSITORY,
  tag: RELEASE_TAG,
  archiveName,
  archiveAssetId: archiveAsset.id,
  signature,
  apiUrl: GITHUB_API_URL,
});

console.log(`Verified draft release ${RELEASE_TAG} (${releaseId}), assets and updater notes.`);
