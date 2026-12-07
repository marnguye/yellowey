import { assertReleaseMetadata } from "./updaterMetadata.mjs";

const {
  GITHUB_TOKEN,
  GITHUB_REPOSITORY,
  GITHUB_API_URL = "https://api.github.com",
  RELEASE_TAG,
  EXPECTED_NOTES,
  EXPECTED_VERSION,
} = process.env;
if (!GITHUB_TOKEN || !GITHUB_REPOSITORY || !RELEASE_TAG || !EXPECTED_NOTES || !EXPECTED_VERSION)
  throw new Error("Missing release verification input.");

async function request(url, accept = "application/vnd.github+json") {
  const response = await fetch(url, {
    headers: {
      authorization: `Bearer ${GITHUB_TOKEN}`,
      accept,
      "x-github-api-version": "2022-11-28",
    },
  });
  if (!response.ok) throw new Error(`GitHub release verification failed (${response.status}).`);
  return response;
}

const api = GITHUB_API_URL.replace(/\/$/, "");
const releaseResponse = await request(
  `${api}/repos/${GITHUB_REPOSITORY}/releases/tags/${encodeURIComponent(RELEASE_TAG)}`,
);
const release = await releaseResponse.json();
const asset = release.assets?.find((item) => item.name === "latest.json");
if (!asset) throw new Error("Draft release is missing latest.json.");
const metadataResponse = await request(asset.url, "application/octet-stream");
const metadata = await metadataResponse.json();
assertReleaseMetadata({
  release,
  metadata,
  tag: RELEASE_TAG,
  version: EXPECTED_VERSION,
  notes: EXPECTED_NOTES,
});
console.log(`Verified draft release ${RELEASE_TAG} and latest.json notes.`);
