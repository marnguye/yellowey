import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { expect, it } from "vitest";

const validator = path.resolve("scripts/release/validate-release.mjs");

it("validates release notes for an undated historical heading", () => {
  const root = mkdtempSync(path.join(tmpdir(), "yellowey-release-validation-"));
  try {
    mkdirSync(path.join(root, "src-tauri"));
    writeFileSync(path.join(root, "package.json"), '{"version":"0.1.4"}\n');
    writeFileSync(path.join(root, "src-tauri/tauri.conf.json"), '{"version":"0.1.4"}\n');
    writeFileSync(
      path.join(root, "src-tauri/Cargo.toml"),
      '[package]\nname="yellowey"\nversion="0.1.4"\n',
    );
    writeFileSync(
      path.join(root, "src-tauri/Cargo.lock"),
      '[[package]]\nname = "yellowey"\nversion = "0.1.4"\n',
    );
    writeFileSync(
      path.join(root, "CHANGELOG.md"),
      "# Changelog\n\n## Unreleased\n\n## 0.1.4\n\n- **Added:** Historical release.\n",
    );
    const result = spawnSync(process.execPath, [validator, "v0.1.4"], {
      cwd: root,
      encoding: "utf8",
    });
    expect(result.status).toBe(0);
    expect(result.stdout).toContain("Validated v0.1.4; 1 release entries.");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
