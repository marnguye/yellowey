import { describe, expect, it } from "vitest";

import { getDateKey } from "../../../shared/calendarDate";
import { parseCommandLine, suggestCommands } from "./calendarCommandLine";

const id = (input: string) => {
  const result = parseCommandLine(input);

  return result.ok && result.action.type === "command" ? result.action.id : result;
};

describe("parseCommandLine", () => {
  it("maps the supported commands", () => {
    expect(id("today")).toBe("calendar.today");
    expect(id(":week")).toBe("calendar.view.week");
    expect(id("  Month ")).toBe("calendar.view.month");
    expect(id("day")).toBe("calendar.view.day");
    expect(id("new")).toBe("event.create");
    expect(id("sidebar")).toBe("sidebar.toggle");
    expect(id("help")).toBe("help.open");
    expect(id("view 4")).toBe("calendar.view.4days");
  });

  it("validates goto dates", () => {
    const ok = parseCommandLine("goto 2028-02-29");

    expect(ok.ok && ok.action.type === "goto" && getDateKey(ok.action.date)).toBe("2028-02-29");
    expect(parseCommandLine("goto 2027-02-29").ok).toBe(false);
    expect(parseCommandLine("goto").ok).toBe(false);
    expect(parseCommandLine("goto tomorrow").ok).toBe(false);
  });

  it("rejects bad views, arguments and unknown input", () => {
    for (const input of [
      "view 7",
      "view",
      "view 2 3",
      "today now",
      "rm -rf",
      "constructor",
      "toString",
      "__proto__",
      "",
      "   ",
    ]) {
      expect(parseCommandLine(input).ok, input).toBe(false);
    }
  });
});

describe("suggestCommands", () => {
  it("filters by prefix of the command name", () => {
    expect(suggestCommands("w").map((entry) => entry.name)).toEqual(["week"]);
    expect(suggestCommands("goto 2026").map((entry) => entry.name)).toEqual(["goto"]);
    expect(suggestCommands("").length).toBeGreaterThan(5);
    expect(suggestCommands("zzz")).toEqual([]);
  });
});
