import { execFileSync } from "node:child_process";
import { isAbsolute, resolve } from "node:path";

const packageNamePattern = /^(?:@[a-z0-9][a-z0-9._~-]*\/)?[a-z0-9][a-z0-9._~-]*$/;
const versionPattern =
  /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-[0-9A-Za-z.-]+)?(?:\+[0-9A-Za-z.-]+)?$/;

export function parseLicenseReport(output) {
  let report;

  try {
    report = JSON.parse(output);
  } catch {
    throw new Error("Invalid JSON dependency license report.");
  }

  if (
    !report ||
    typeof report !== "object" ||
    Array.isArray(report) ||
    Object.keys(report).length === 0
  ) {
    throw new Error("Invalid or empty dependency license report.");
  }

  const identities = new Map();

  for (const [license, packages] of Object.entries(report)) {
    if (
      typeof license !== "string" ||
      !license.trim() ||
      !Array.isArray(packages) ||
      packages.length === 0
    ) {
      throw new Error(`Invalid license group: ${license}`);
    }

    for (const pkg of packages) {
      if (
        !pkg ||
        typeof pkg.name !== "string" ||
        !packageNamePattern.test(pkg.name) ||
        pkg.license !== license ||
        !Array.isArray(pkg.versions) ||
        pkg.versions.length === 0 ||
        pkg.versions.some(
          (version) => typeof version !== "string" || !versionPattern.test(version),
        ) ||
        new Set(pkg.versions).size !== pkg.versions.length ||
        !Array.isArray(pkg.paths) ||
        pkg.paths.length === 0 ||
        pkg.paths.some(
          (path) =>
            typeof path !== "string" ||
            !path.trim() ||
            !isAbsolute(path) ||
            resolve(path) !== path ||
            path.includes("\u0000"),
        )
      ) {
        throw new Error(`Invalid package metadata in ${license} group.`);
      }

      if (new Set(pkg.paths).size !== pkg.paths.length) {
        throw new Error(`Duplicate package paths in ${license} group.`);
      }

      for (const version of pkg.versions) {
        const key = `${pkg.name}@${version}`;
        const previous = identities.get(key);

        if (previous && previous !== license) {
          throw new Error(`Conflicting license records: ${key}`);
        }

        identities.set(key, license);
      }
    }
  }

  return report;
}

export function readLicenses(production) {
  if (typeof production !== "boolean") {
    throw new Error("Invalid dependency scope.");
  }

  const args = ["licenses", "list", "--json"];

  if (production) {
    args.push("--prod");
  }

  const output = execFileSync("pnpm", args, {
    encoding: "utf8",
    maxBuffer: 16 * 1024 * 1024,
  });

  return parseLicenseReport(output);
}
