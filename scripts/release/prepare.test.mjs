import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { expect, it } from "vitest";
import { prepareRelease } from "./prepare.mjs";
import { parseChangelog, releaseNotes } from "./changelog.mjs";

function fixture() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "yellowey-release-"));
  fs.mkdirSync(path.join(root, "src-tauri"), { recursive: true });
  fs.mkdirSync(path.join(root, "src-tauri/gen/apple/yellowey_iOS"), { recursive: true });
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
    path.join(root, "src-tauri/gen/apple/project.yml"),
    'targets:\n  yellowey_iOS:\n    settings:\n      base:\n        CFBundleShortVersionString: 0.1.4\n        CFBundleVersion: "0.1.4"\n',
  );
  fs.writeFileSync(
    path.join(root, "src-tauri/gen/apple/yellowey_iOS/Info.plist"),
    "<key>CFBundleShortVersionString</key>\n<string>0.1.4</string>\n<key>CFBundleVersion</key>\n<string>0.1.4</string>\n",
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
  const result = prepareRelease({ root, part, runChecks: false });
  expect(result.version).toBe(version);
  for (const file of [
    "src-tauri/gen/apple/project.yml",
    "src-tauri/gen/apple/yellowey_iOS/Info.plist",
  ]) {
    expect(fs.readFileSync(path.join(root, file), "utf8")).toContain(version);
  }
  expect(JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8")).version).toBe(
    version,
  );
  expect(fs.readFileSync(path.join(root, "CHANGELOG.md"), "utf8")).toContain(`## ${version}\n\n`);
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
  const files = [
    "package.json",
    "src-tauri/tauri.conf.json",
    "src-tauri/Cargo.toml",
    "src-tauri/Cargo.lock",
    "src-tauri/gen/apple/project.yml",
    "src-tauri/gen/apple/yellowey_iOS/Info.plist",
    "CHANGELOG.md",
  ];
  const original = new Map(
    files.map((file) => [file, fs.readFileSync(path.join(root, file), "utf8")]),
  );
  const result = prepareRelease({ root, part: "patch", dryRun: true });
  expect(result.files).toContain("src-tauri/Cargo.lock");
  for (const [file, contents] of original) {
    expect(fs.readFileSync(path.join(root, file), "utf8"), file).toBe(contents);
  }
  fs.rmSync(root, { recursive: true, force: true });
});

it("restores its files on failed checks and preserves unrelated changes", () => {
  const root = fixture();
  const affected = [
    "package.json",
    "src-tauri/tauri.conf.json",
    "src-tauri/Cargo.toml",
    "src-tauri/Cargo.lock",
    "src-tauri/gen/apple/project.yml",
    "src-tauri/gen/apple/yellowey_iOS/Info.plist",
    "CHANGELOG.md",
  ];
  const before = new Map(
    affected.map((file) => [file, fs.readFileSync(path.join(root, file), "utf8")]),
  );
  fs.writeFileSync(path.join(root, "unrelated.txt"), "keep");
  expect(() =>
    prepareRelease({
      root,
      part: "patch",
      runChecks: () => {
        throw new Error("failed");
      },
    }),
  ).toThrow("failed");
  for (const [file, contents] of before) {
    expect(fs.readFileSync(path.join(root, file), "utf8"), file).toBe(contents);
  }
  expect(fs.readFileSync(path.join(root, "unrelated.txt"), "utf8")).toBe("keep");
  fs.rmSync(root, { recursive: true, force: true });
});

it("rejects inconsistent versions before writing", () => {
  const root = fixture();
  fs.writeFileSync(path.join(root, "src-tauri/tauri.conf.json"), '{"version":"0.1.3"}\n');
  expect(() => prepareRelease({ root, part: "patch", dryRun: true })).toThrow("metadata disagrees");
  fs.rmSync(root, { recursive: true, force: true });
});

it("rejects stale iOS build metadata before writing", () => {
  const root = fixture();
  const file = path.join(root, "src-tauri/gen/apple/project.yml");
  fs.writeFileSync(
    file,
    fs.readFileSync(file, "utf8").replace('CFBundleVersion: "0.1.4"', 'CFBundleVersion: "0.1.3"'),
  );
  expect(() => prepareRelease({ root, part: "patch", dryRun: true })).toThrow("metadata disagrees");
  fs.rmSync(root, { recursive: true, force: true });
});

it("serializes all release headings without dates", () => {
  const root = fixture();

  try {
    const file = path.join(root, "CHANGELOG.md");

    fs.writeFileSync(
      file,
      [
        "# Changelog",
        "",
        "## Unreleased",
        "",
        "- **Added:** A feature.",
        "",
        "## 0.1.4 - 2026-12-07",
        "",
        "- **Fixed:** Existing bug.",
        "",
      ].join("\n"),
    );

    prepareRelease({
      root,
      part: "patch",
      runChecks: false,
    });

    const source = fs.readFileSync(file, "utf8");
    const changelog = parseChangelog(source);

    expect(source).toContain("## 0.1.5\n\n");
    expect(source).toContain("## 0.1.4\n\n");

    expect(changelog.releases.every((release) => release.date === null)).toBe(true);

    expect(releaseNotes(changelog, "0.1.4")).toBe("- **Fixed:** Existing bug.");
  } finally {
    fs.rmSync(root, {
      recursive: true,
      force: true,
    });
  }
});
