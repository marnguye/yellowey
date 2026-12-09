import { describe, expect, it } from "vitest";

import { rankSearchFields } from "./searchRanking";
import { tokenizeSearchQuery } from "./searchText";

function rank(value: string, query: string) {
  return rankSearchFields([{ value, weight: 1 }], tokenizeSearchQuery(query));
}

describe("rankSearchFields", () => {
  it("ranks exact matches above prefixes", () => {
    expect(rank("Meeting", "meeting")).toBeGreaterThan(rank("Meeting with David", "meeting") ?? 0);
  });

  it("ranks prefixes above word matches", () => {
    expect(rank("Meeting with David", "meeting")).toBeGreaterThan(
      rank("Weekly meeting", "meeting") ?? 0,
    );
  });

  it("ranks words above substrings", () => {
    expect(rank("Weekly meeting", "meeting")).toBeGreaterThan(
      rank("Premeeting notes", "meeting") ?? 0,
    );
  });

  it("recognizes words separated by punctuation", () => {
    expect(rank("Weekly: meeting", "meeting")).toBe(50);
  });

  it("matches normalized Unicode text", () => {
    expect(rank("Schůzka", "schuzka")).toBe(100);
  });

  it("requires every query token to match", () => {
    expect(rank("Development meeting", "meeting praha")).toBeNull();
  });

  it("matches multiple tokens across different fields", () => {
    expect(
      rankSearchFields(
        [
          { value: "Team meeting", weight: 4 },
          { value: "Praha", weight: 1 },
        ],
        tokenizeSearchQuery("meeting praha"),
      ),
    ).toBeGreaterThan(0);
  });

  it("uses the highest scoring field for each token", () => {
    expect(
      rankSearchFields(
        [
          { value: "Meeting", weight: 4 },
          { value: "Meeting", weight: 1 },
        ],
        ["meeting"],
      ),
    ).toBe(400);
  });

  it("returns no match for an empty query", () => {
    expect(rank("Meeting", "")).toBeNull();
  });

  it("returns no match for empty fields", () => {
    expect(rankSearchFields([{ value: "", weight: 1 }], ["meeting"])).toBeNull();
  });

  it("does not interpret queries as regular expressions", () => {
    expect(rank("Meeting", ".*")).toBeNull();
    expect(rank("Review [draft]", "[draft]")).toBe(25);
  });
});
