import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { isIsoDate, isStableVersion, parseChangelog, serializeEntry } from "./changelog.mjs";
import { readVersionMetadata } from "./versionMetadata.mjs";

const FILES = [
  "package.json",
  "src-tauri/tauri.conf.json",
  "src-tauri/Cargo.toml",
  "src-tauri/Cargo.lock",
  "CHANGELOG.md",
];

function bump(version, part) {
  if (!isStableVersion(version)) throw new Error("Application version must be stable semver.");
  const [major, minor, patch] = version.split(".").map(Number);
  return part === "major"
    ? `${major + 1}.0.0`
    : part === "minor"
      ? `${major}.${minor + 1}.0`
      : `${major}.${minor}.${patch + 1}`;
}

function updateVersions(contents, current, next) {
  const pkg = JSON.parse(contents.get("package.json"));
  pkg.version = next;
  contents.set("package.json", `${JSON.stringify(pkg, null, 2)}\n`);
  const config = JSON.parse(contents.get("src-tauri/tauri.conf.json"));
  config.version = next;
  contents.set("src-tauri/tauri.conf.json", `${JSON.stringify(config, null, 2)}\n`);
  contents.set(
    "src-tauri/Cargo.toml",
    contents.get("src-tauri/Cargo.toml").replace(/^version\s*=\s*"[^"]+"/m, `version = "${next}"`),
  );
  const lock = contents
    .get("src-tauri/Cargo.lock")
    .replace(/(\[\[package\]\]\nname = "yellowey"\nversion = ")[^"]+("\n)/, `$1${next}$2`);
  if (lock === contents.get("src-tauri/Cargo.lock") && current !== next)
    throw new Error("Yellowey Cargo.lock entry was not updated.");
  contents.set("src-tauri/Cargo.lock", lock);
}

function serializeChangelog(changelog, version, date) {
  const historical = changelog.releases.map((release) =>
    [
      `## ${release.version}${release.date ? ` - ${release.date}` : ""}`,
      "",
      ...release.entries.map(serializeEntry),
    ].join("\n"),
  );
  const prepared = [
    `## ${version} - ${date}`,
    "",
    ...changelog.unreleased.map(serializeEntry),
  ].join("\n");
  return ["# Changelog", "## Unreleased", prepared, ...historical].join("\n\n") + "\n";
}

export function prepareRelease({
  root,
  part,
  date = new Date().toISOString().slice(0, 10),
  dryRun = false,
  runChecks = true,
}) {
  if (!["patch", "minor", "major"].includes(part))
    throw new Error("Version part must be patch, minor, or major.");
  if (!isIsoDate(date)) throw new Error("Release date must be a valid ISO date.");
  const original = new Map(
    FILES.map((file) => [file, fs.readFileSync(path.join(root, file), "utf8")]),
  );
  const contents = new Map(original);
  const current = readVersionMetadata(Object.fromEntries(contents));
  const changelog = parseChangelog(contents.get("CHANGELOG.md"));
  if (!changelog.unreleased.length) throw new Error("Unreleased must contain completed changes.");
  const next = bump(current, part);
  if (changelog.releases.some((release) => release.version === next))
    throw new Error(`Version ${next} is already prepared.`);
  contents.set("CHANGELOG.md", serializeChangelog(changelog, next, date));
  updateVersions(contents, current, next);
  const resulting = parseChangelog(contents.get("CHANGELOG.md"));
  const release = resulting.releases[0];
  if (
    release.version !== next ||
    release.date !== date ||
    release.entries.length !== changelog.unreleased.length
  )
    throw new Error("Prepared changelog validation failed.");
  const changed = FILES.filter((file) => contents.get(file) !== original.get(file));
  const result = { version: next, date, files: changed };
  if (dryRun) return result;
  try {
    for (const file of changed) fs.writeFileSync(path.join(root, file), contents.get(file));
    if (runChecks) {
      const check =
        typeof runChecks === "function"
          ? runChecks()
          : spawnSync("pnpm", ["check"], { cwd: root, stdio: "inherit" });
      if (check !== undefined && check !== true && check.status !== 0)
        throw new Error(`Project checks failed${check.error ? `: ${check.error.message}` : "."}`);
    }
    return result;
  } catch (error) {
    for (const file of changed) fs.writeFileSync(path.join(root, file), original.get(file));
    throw error;
  }
}

if (
  process.argv[1] &&
  path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname)
) {
  try {
    const [part, ...flags] = process.argv.slice(2);
    const result = prepareRelease({
      root: process.cwd(),
      part,
      dryRun: flags.includes("--dry-run"),
    });
    console.log(`Release ${result.version} dated ${result.date}`);
    console.log(`Affected files: ${result.files.join(", ")}`);
  } catch (error) {
    console.error(error instanceof Error ? error.message : "Release preparation failed.");
    process.exitCode = 1;
  }
}
