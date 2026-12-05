import { describe, expect, it } from "vitest";

import { validateEvent } from "./eventValidation";
import fixtures from "./eventValidation.fixtures.json";

describe("validation shared with the native backend", () => {
  it.each(fixtures.cases)("$input", ({ input, output, error }) => {
    const validate = () => validateEvent(input);

    if (error) {
      expect(validate).toThrow(error);
    } else {
      expect(validate()).toEqual(output);
    }
  });

  it.each(fixtures.limits)("$field × $count", ({ field, character, count, valid }) => {
    const validate = () =>
      validateEvent({
        title: "Meeting",
        startsAt: "2026-12-17T09:00:00Z",
        endsAt: "2026-12-17T10:00:00Z",
        [field]: character.repeat(count),
      });

    if (valid) {
      expect(validate).not.toThrow();
    } else {
      expect(validate).toThrow("cannot exceed");
    }
  });
});
