import { expect, it } from "vitest";
import { changelogPlugin } from "./changelogPlugin.mjs";

it("embeds released entries only as deterministic virtual data", () => {
  const source = changelogPlugin(".").load("\0virtual:yellowey-changelog");
  expect(source).not.toContain("Automatic patch updates on macOS");
  expect(source).toContain('"version":"0.1.4"');
  expect(source).toBe(changelogPlugin(".").load("\0virtual:yellowey-changelog"));
});
