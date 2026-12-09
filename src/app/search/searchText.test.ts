import { describe, expect, it } from "vitest";

import { normalizeSearchText, tokenizeSearchQuery } from "./searchText";

describe("normalizeSearchText", () => {
  it.each([
    ["SCHŮZKA", "schuzka"],
    ["Příští týden", "pristi tyden"],
    ["  Team   Meeting  ", "team meeting"],
    ["Team\tMeeting\nToday", "team meeting today"],
    ["", ""],
    ["   ", ""],
    ["Cafe\u0301", "cafe"],
    ["Ｆｕｌｌｗｉｄｔｈ", "fullwidth"],
  ])("normalizes %j", (input, expected) => {
    expect(normalizeSearchText(input)).toBe(expected);
  });
});

describe("tokenizeSearchQuery", () => {
  it("returns normalized tokens", () => {
    expect(tokenizeSearchQuery("  Schůzka Praha  ")).toEqual(["schuzka", "praha"]);
  });

  it("removes duplicate tokens", () => {
    expect(tokenizeSearchQuery("Meeting meeting MEETING")).toEqual(["meeting"]);
  });

  it("returns no tokens for an empty query", () => {
    expect(tokenizeSearchQuery("")).toEqual([]);
    expect(tokenizeSearchQuery("   ")).toEqual([]);
  });
});
