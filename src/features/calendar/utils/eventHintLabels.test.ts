import { describe, expect, it } from "vitest";

import { createEventHintLabels, EVENT_HINT_ALPHABET } from "./eventHintLabels";

describe("createEventHintLabels", () => {
  it("returns no labels for an empty event list", () => {
    expect(createEventHintLabels(0)).toEqual([]);
  });

  it("prioritizes home row keys", () => {
    expect(createEventHintLabels(5)).toEqual(["a", "s", "d", "f", "g"]);
  });

  it("uses single-character labels up to alphabet capacity", () => {
    expect(createEventHintLabels(EVENT_HINT_ALPHABET.length)).toEqual([...EVENT_HINT_ALPHABET]);
  });

  it("expands labels when alphabet capacity is exceeded", () => {
    const labels = createEventHintLabels(27);

    expect(labels).toHaveLength(27);
    expect(labels[0]).toBe("aa");
    expect(labels[1]).toBe("as");
    expect(labels[26]).toBe("sa");
    expect(labels.every((label) => label.length === 2)).toBe(true);
  });

  it.each([1, 10, 26, 27, 100, 676, 677, 1000])(
    "generates unique prefix-free labels for %i events",
    (count) => {
      const labels = createEventHintLabels(count);

      expect(labels).toHaveLength(count);
      expect(new Set(labels).size).toBe(count);
      expect(new Set(labels.map((label) => label.length)).size).toBe(1);
    },
  );

  it("generates deterministic labels", () => {
    expect(createEventHintLabels(100)).toEqual(createEventHintLabels(100));
  });

  it.each([-1, 1.5, NaN, Infinity])("rejects invalid counts: %s", (count) => {
    expect(() => createEventHintLabels(count)).toThrow(RangeError);
  });
});
