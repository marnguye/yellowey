import { describe, expect, it } from "vitest";

import {
  classifyUpdate,
  shouldDownloadAutomatically,
  supportsAutomaticUpdates,
} from "./updatePolicy";

describe("classifyUpdate", () => {
  it.each([
    ["0.1.5", "0.1.6", "patch"],
    ["0.1.5", "0.1.10", "patch"],
    ["0.1.5", "0.2.0", "minor"],
    ["0.1.5", "1.0.0", "major"],
    ["1.9.9", "2.0.0", "major"],
    ["1.9.9", "1.10.0", "minor"],
    ["0.1.5", "0.1.4", null],
    ["0.2.0", "0.1.9", null],
    ["1.0.0", "0.9.9", null],
    ["0.1.5", "0.1.5", null],
    ["0.1.5", "0.2.0-beta.1", null],
    ["0.1.5", "0.1.6-rc.1", null],
    ["0.1.5", "0.1.6+build", null],
    ["invalid", "0.1.6", null],
    ["0.1.5", "invalid", null],
    ["0.1.5", "0.01.6", null],
    ["0.1.5", "v0.1.6", null],
    ["0.1.5", "0.1.9007199254740992", null],
  ] as const)("%s → %s returns %s", (current, next, expected) => {
    expect(classifyUpdate(current, next)).toBe(expected);
  });
});

describe("shouldDownloadAutomatically", () => {
  it("downloads patches when enabled", () => {
    expect(shouldDownloadAutomatically("patch", true)).toBe(true);
  });

  it("respects disabled automatic updates", () => {
    expect(shouldDownloadAutomatically("patch", false)).toBe(false);
  });

  it("requires approval for minor and major updates", () => {
    expect(shouldDownloadAutomatically("minor", true)).toBe(false);
    expect(shouldDownloadAutomatically("major", true)).toBe(false);
  });
});

describe("supportsAutomaticUpdates", () => {
  it("enables updates only in production macOS native apps", () => {
    expect(supportsAutomaticUpdates(true, true, "macos")).toBe(true);
    expect(supportsAutomaticUpdates(false, true, "macos")).toBe(false);
    expect(supportsAutomaticUpdates(true, false, "macos")).toBe(false);
    expect(supportsAutomaticUpdates(true, true, "ios")).toBe(false);
    expect(supportsAutomaticUpdates(true, true, "android")).toBe(false);
    expect(supportsAutomaticUpdates(true, true, "other")).toBe(false);
  });
});
