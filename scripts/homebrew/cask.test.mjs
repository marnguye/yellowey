import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import {
  compareVersions,
  readCaskVersionAndChecksum,
  requirePublishedRelease,
  selectUniversalDmg,
  updateCaskText,
  validateSha256,
  versionFromTag,
} from "./cask.mjs";

const cask = readFileSync("scripts/homebrew/fixtures/yellowey.rb", "utf8");
const checksum = readCaskVersionAndChecksum(cask).sha256;

describe("Homebrew release validation", () => {
  it("accepts canonical published releases and exact universal DMG", () => {
    const release = {
      id: 12,
      tag_name: "v0.1.9",
      draft: false,
      prerelease: false,
      assets: [{ id: 2, name: "yellowey_0.1.9_universal.dmg", state: "uploaded", size: 20 }],
    };
    expect(requirePublishedRelease(release, "v0.1.9")).toBe("0.1.9");
    expect(selectUniversalDmg(release, "0.1.9")).toEqual(release.assets[0]);
    expect(versionFromTag("v0.1.9")).toBe("0.1.9");
  });

  it.each(["0.1.9", "v0.1", "v0.1.9-rc.1", "v01.1.9", "v0.1.9+build"])(
    "rejects malformed or noncanonical tag %s",
    (tag) => expect(() => versionFromTag(tag)).toThrow(),
  );

  it("rejects draft, prerelease, and mismatched releases", () => {
    for (const release of [
      { id: 1, tag_name: "v0.1.9", draft: true, prerelease: false },
      { id: 1, tag_name: "v0.1.9", draft: false, prerelease: true },
      { id: 1, tag_name: "v0.1.8", draft: false, prerelease: false },
    ]) {
      expect(() => requirePublishedRelease(release, "v0.1.9")).toThrow();
    }
  });

  it("rejects missing, duplicate, or invalid DMG assets", () => {
    const valid = { id: 2, name: "yellowey_0.1.9_universal.dmg", state: "uploaded", size: 20 };
    expect(() => selectUniversalDmg({ assets: [] }, "0.1.9")).toThrow(/exactly one/);
    expect(() => selectUniversalDmg({ assets: [valid, valid] }, "0.1.9")).toThrow(/exactly one/);
    expect(() => selectUniversalDmg({ assets: [{ ...valid, size: 0 }] }, "0.1.9")).toThrow();
  });

  it("validates checksums, rejects downgrades, and makes same-version runs idempotent", () => {
    expect(validateSha256(checksum)).toBe(checksum);
    expect(() => validateSha256("not-a-checksum")).toThrow();
    expect(compareVersions("0.10.0", "0.9.9")).toBe(1);
    expect(updateCaskText(cask, "0.1.8", checksum)).toEqual({ source: cask, changed: false });
    expect(() => updateCaskText(cask, "0.1.7", checksum)).toThrow(/downgrade/);
    expect(() => updateCaskText(cask, "0.1.8", "b".repeat(64))).toThrow(/different checksum/);
  });

  it("updates only version and checksum while preserving unrelated cask fields", () => {
    const updated = updateCaskText(cask, "0.1.9", "b".repeat(64));
    expect(updated.changed).toBe(true);
    expect(updated.source).toContain('version "0.1.9"');
    expect(updated.source).toContain(`sha256 "${"b".repeat(64)}"`);
    expect(
      updated.source
        .replace('version "0.1.9"', 'version "0.1.8"')
        .replace(`sha256 "${"b".repeat(64)}"`, `sha256 "${checksum}"`),
    ).toBe(cask);
  });

  it("rejects unexpected cask structure", () => {
    expect(() =>
      updateCaskText(cask.replace("auto_updates true", "auto_updates false"), "0.1.9", checksum),
    ).toThrow();
    expect(() =>
      updateCaskText(cask.replace('app "yellowey.app"', 'app "other.app"'), "0.1.9", checksum),
    ).toThrow();
    expect(() => updateCaskText(`${cask}  version "0.1.8"\n`, "0.1.9", checksum)).toThrow();
  });
});
