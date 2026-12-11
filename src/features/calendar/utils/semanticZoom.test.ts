import { describe, expect, it } from "vitest";

import { getSemanticZoomView } from "./semanticZoom";

describe("getSemanticZoomView", () => {
  it.each([
    ["month", 1, "week"],
    ["week", 1, 3],
    [3, 1, "day"],
    ["day", 1, "day"],
    ["day", -1, 3],
    [2, -1, 3],
    [3, -1, "week"],
    [4, 1, 3],
    [6, 1, 3],
    [4, -1, "week"],
    [6, -1, "week"],
    ["week", -1, "month"],
    ["month", -1, "month"],
  ] as const)("maps %s by %i to %s", (view, direction, expected) => {
    expect(getSemanticZoomView(view, direction)).toBe(expected);
  });
});
