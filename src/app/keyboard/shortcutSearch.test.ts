import { describe, expect, it } from "vitest";

import { getShortcutGroups } from "./shortcutReference";
import { searchShortcutGroups } from "./shortcutSearch";

describe("searchShortcutGroups", () => {
  const groups = getShortcutGroups();

  it.each(["", " ", "   "])("returns all groups for empty query %j", (query) => {
    expect(searchShortcutGroups(groups, query)).toEqual(groups);
  });

  it("finds editor commands by key", () => {
    const rows = searchShortcutGroups(groups, ":wq").flatMap(({ rows }) => rows);

    expect(rows.some(({ keys }) => keys === ":wq")).toBe(true);
  });

  it.each(["ga", ":w", ":wq", ":q", ":q!", ":today", "settings"])(
    "finds the reference for %s",
    (query) => {
      expect(
        searchShortcutGroups(groups, query).flatMap(({ rows }) => rows).length,
      ).toBeGreaterThan(0);
    },
  );

  it("supports case-insensitive descriptions", () => {
    expect(searchShortcutGroups(groups, "SAVE")).toEqual(searchShortcutGroups(groups, "save"));
  });

  it("supports multiple search tokens", () => {
    const results = searchShortcutGroups(groups, "editor save");

    expect(results.length).toBeGreaterThan(0);

    expect(results.every(({ context }) => context === "eventEditor")).toBe(true);
  });

  it("searches keyboard modes", () => {
    const rows = searchShortcutGroups(groups, "visual").flatMap(({ rows }) => rows);

    expect(rows.length).toBeGreaterThan(0);
  });

  it("searches descriptions without case sensitivity and normalizes Unicode", () => {
    expect(searchShortcutGroups(groups, "ＳＥＴＴＩＮＧＳ")).toEqual(
      searchShortcutGroups(groups, "settings"),
    );
    expect(searchShortcutGroups(groups, "：ｗｑ").flatMap(({ rows }) => rows)).toContainEqual(
      expect.objectContaining({ keys: ":wq" }),
    );
  });

  it("preserves case when matching Vim key names", () => {
    const keyGroups = [
      {
        name: "Calendar",
        context: "calendar" as const,
        rows: [
          { keys: "g", description: "Move forward", modes: ["normal" as const] },
          { keys: "G", description: "Month boundary", modes: ["normal" as const] },
        ],
      },
    ];

    expect(
      searchShortcutGroups(keyGroups, "g")
        .flatMap(({ rows }) => rows)
        .map(({ keys }) => keys),
    ).toEqual(["g"]);
    expect(
      searchShortcutGroups(keyGroups, "G")
        .flatMap(({ rows }) => rows)
        .map(({ keys }) => keys),
    ).toEqual(["G"]);
  });

  it("returns no groups for unknown queries", () => {
    expect(searchShortcutGroups(groups, "nonexistent-shortcut")).toEqual([]);
  });

  it("does not mutate the reference", () => {
    const original = getShortcutGroups();

    searchShortcutGroups(groups, "save");

    expect(groups).toEqual(original);
  });
});
