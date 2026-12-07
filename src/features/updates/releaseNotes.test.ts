import { getSafeReleaseNotes } from "./releaseNotes";
import { expect, it } from "vitest";

it("keeps bounded remote notes as plain text and normalizes line endings", () => {
  expect(getSafeReleaseNotes("<script>hello</script>\r\n- Added: item")).toBe(
    "<script>hello</script>\n- Added: item",
  );
  expect(getSafeReleaseNotes("\u0000")).toBeNull();
});

it("ignores missing and oversized release notes", () => {
  expect(getSafeReleaseNotes(null)).toBeNull();
  expect(getSafeReleaseNotes("x".repeat(6001))).toBeNull();
});
