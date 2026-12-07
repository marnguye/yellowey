import { parseChangelog, releaseNotes } from "../../../scripts/release/changelog.mjs";
import { expect, it } from "vitest";

const source =
  "# Changelog\r\n\r\n## Unreleased\r\n\r\n## 0.2.0 - 2026-02-28\r\n\r\n- **Added:** A feature.\r\n\r\n## 0.1.4\r\n\r\n- **Fixed:** A bug.";

it("parses CRLF, empty Unreleased and optional historical dates deterministically", () => {
  const parsed = parseChangelog(source);
  expect(parsed).toEqual(parseChangelog(source));
  expect(parsed.unreleased).toEqual([]);
  expect(parsed.releases.map(({ version, date }) => [version, date])).toEqual([
    ["0.2.0", "2026-02-28"],
    ["0.1.4", null],
  ]);
});

it("extracts only selected release entries", () => {
  expect(releaseNotes(parseChangelog(source), "0.2.0")).toBe("- **Added:** A feature.");
  expect(() => releaseNotes(parseChangelog(source), "0.1.4")).toThrow("requires a valid date");
  expect(() => releaseNotes(parseChangelog(source), "0.1.3")).toThrow("Missing changelog section");
});

it.each([
  ["duplicate unreleased", "# Changelog\n\n## Unreleased\n## Unreleased"],
  [
    "duplicate version",
    "# Changelog\n\n## Unreleased\n\n## 0.1.4\n\n- **Added:** A.\n\n## 0.1.4\n\n- **Fixed:** B.",
  ],
  [
    "ascending version",
    "# Changelog\n\n## Unreleased\n\n## 0.1.1\n\n- **Added:** A.\n\n## 0.1.2\n\n- **Fixed:** B.",
  ],
  ["invalid date", "# Changelog\n\n## Unreleased\n\n## 0.1.2 - 2026-02-30"],
  ["unsupported type", "# Changelog\n\n## Unreleased\n\n- **Changed:** A."],
  ["empty description", "# Changelog\n\n## Unreleased\n\n- **Added:**   "],
  ["malformed entry", "# Changelog\n\n## Unreleased\n\n* Added: A."],
])("rejects %s", (_name, text) => {
  expect(() => parseChangelog(text)).toThrow();
});
