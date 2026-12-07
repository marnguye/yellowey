import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { expect, it } from "vitest";
import { prepareRelease } from "./prepare.mjs";
import { parseChangelog, releaseNotes } from "./changelog.mjs";

function fixture() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "yellowey-release-"));
  fs.mkdirSync(path.join(root, "src-tauri"), { recursive: true });
  fs.writeFileSync(path.join(root, "package.json"), '{"version":"0.1.4"}\n');
  fs.writeFileSync(path.join(root, "src-tauri/tauri.conf.json"), '{"version":"0.1.4"}\n');
  fs.writeFileSync(
    path.join(root, "src-tauri/Cargo.toml"),
    '[package]\nname = "yellowey"\nversion = "0.1.4"\n',
  );
  fs.writeFileSync(
    path.join(root, "src-tauri/Cargo.lock"),
    '[[package]]\nname = "yellowey"\nversion = "0.1.4"\n',
  );
  fs.writeFileSync(
    path.join(root, "CHANGELOG.md"),
    "# Changelog\n\n## Unreleased\n\n- **Added:** A feature.\n\n## 0.1.4\n\n- **Fixed:** Existing bug.\n",
  );
  return root;
}

it.each([
  ["patch", "0.1.5"],
  ["minor", "0.2.0"],
  ["major", "1.0.0"],
])("prepares %s as %s", (part, version) => {
  const root = fixture();
  const result = prepareRelease({ root, part, date: "2026-12-07", runChecks: false });
  expect(result.version).toBe(version);
  expect(JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8")).version).toBe(
    version,
  );
  expect(fs.readFileSync(path.join(root, "CHANGELOG.md"), "utf8")).toContain(
    `## ${version} - 2026-12-07`,
  );
  expect(fs.readFileSync(path.join(root, "CHANGELOG.md"), "utf8")).toContain(
    "## 0.1.4\n\n- **Fixed:** Existing bug.",
  );
  expect(fs.readFileSync(path.join(root, "CHANGELOG.md"), "utf8")).toContain(
    "## Unreleased\n\n## ",
  );
  expect(fs.readFileSync(path.join(root, "src-tauri/Cargo.lock"), "utf8")).toContain(
    `name = "yellowey"\nversion = "${version}"`,
  );
  expect(
    releaseNotes(parseChangelog(fs.readFileSync(path.join(root, "CHANGELOG.md"), "utf8")), version),
  ).toBe("- **Added:** A feature.");
  fs.rmSync(root, { recursive: true, force: true });
});

it("dry-run reports files without changing contents", () => {
  const root = fixture();
  const original = fs.readFileSync(path.join(root, "CHANGELOG.md"), "utf8");
  const result = prepareRelease({ root, part: "patch", date: "2026-12-07", dryRun: true });
  expect(result.files).toContain("src-tauri/Cargo.lock");
  expect(fs.readFileSync(path.join(root, "CHANGELOG.md"), "utf8")).toBe(original);
  fs.rmSync(root, { recursive: true, force: true });
});

it("restores its files on failed checks and preserves unrelated changes", () => {
  const root = fixture();
  fs.writeFileSync(path.join(root, "unrelated.txt"), "keep");
  const before = fs.readFileSync(path.join(root, "package.json"), "utf8");
  expect(() =>
    prepareRelease({
      root,
      part: "patch",
      date: "2026-12-07",
      runChecks: () => {
        throw new Error("failed");
      },
    }),
  ).toThrow("failed");
  expect(fs.readFileSync(path.join(root, "package.json"), "utf8")).toBe(before);
  expect(fs.readFileSync(path.join(root, "unrelated.txt"), "utf8")).toBe("keep");
  fs.rmSync(root, { recursive: true, force: true });
});

it("rejects inconsistent versions before writing", () => {
  const root = fixture();
  fs.writeFileSync(path.join(root, "src-tauri/tauri.conf.json"), '{"version":"0.1.3"}\n');
  expect(() => prepareRelease({ root, part: "patch", dryRun: true })).toThrow("metadata disagrees");
  fs.rmSync(root, { recursive: true, force: true });
});
