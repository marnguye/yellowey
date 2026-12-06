import { describe, expect, it } from "vitest";

import { getEventPopoverPlacement } from "./eventPopoverPlacement";

const viewport = {
  width: 1440,
  height: 900,
};

describe("getEventPopoverPlacement", () => {
  it("prefers bottom right when enough space is available", () => {
    expect(getEventPopoverPlacement({ x: 400, y: 200 }, viewport)).toEqual({
      side: "right",
      align: "start",
      alignOffset: 8,
    });
  });

  it("places the popover on the left near the right edge", () => {
    expect(getEventPopoverPlacement({ x: 1300, y: 200 }, viewport)).toEqual({
      side: "left",
      align: "start",
      alignOffset: 8,
    });
  });

  it("places the popover above near the bottom edge", () => {
    expect(getEventPopoverPlacement({ x: 400, y: 820 }, viewport)).toEqual({
      side: "right",
      align: "end",
      alignOffset: -8,
    });
  });

  it("uses top left near the bottom right corner", () => {
    expect(getEventPopoverPlacement({ x: 1300, y: 820 }, viewport)).toEqual({
      side: "left",
      align: "end",
      alignOffset: -8,
    });
  });

  it("prefers the available space in a constrained viewport", () => {
    expect(getEventPopoverPlacement({ x: 350, y: 250 }, { width: 500, height: 400 })).toEqual({
      side: "left",
      align: "end",
      alignOffset: -8,
    });
  });
});
