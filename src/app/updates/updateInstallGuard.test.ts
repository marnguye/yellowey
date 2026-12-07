import { describe, expect, it } from "vitest";

import { canInstallUpdate } from "./updateInstallGuard";
import type { UpdateInstallConditions } from "./updateInstallGuard";

const idle: UpdateInstallConditions = {
  editing: false,
  saving: false,
  manipulating: false,
  databaseBusy: false,
  rescheduling: false,
};

describe("canInstallUpdate", () => {
  it("allows installation when the application is idle", () => {
    expect(canInstallUpdate(idle)).toBe(true);
  });

  it.each(["editing", "saving", "manipulating", "databaseBusy", "rescheduling"] as const)(
    "blocks installation while %s",
    (condition) => {
      expect(
        canInstallUpdate({
          ...idle,
          [condition]: true,
        }),
      ).toBe(false);
    },
  );
});
