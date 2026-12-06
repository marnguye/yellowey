import { beforeEach, expect, it, vi } from "vitest";

import {
  DEFAULT_PREFERENCES,
  PREFERENCES_STORAGE_KEY,
  getStartupView,
  loadPreferences,
  parsePreferences,
  savePreferences,
} from "./preferences";

beforeEach(() => localStorage.clear());

it("uses the current application behavior as defaults", () => {
  expect(DEFAULT_PREFERENCES).toEqual({
    appearance: "system",
    startupView: "month",
    lastView: "month",
    firstDayOfWeek: "monday",
    timeFormat: "24h",
    eventDuration: 60,
    vimEnabled: true,
    visibleHours: {
      fullDay: true,
      startHour: 6,
      endHour: 24,
    },
  });
});

it("round-trips saved preferences", () => {
  const next = {
    ...DEFAULT_PREFERENCES,
    appearance: "dark" as const,
    startupView: "last" as const,
    lastView: 4 as const,
    firstDayOfWeek: "sunday" as const,
    timeFormat: "12h" as const,
    eventDuration: 90 as const,
    vimEnabled: false,
  };

  savePreferences(next);

  expect(loadPreferences()).toEqual(next);
  expect(getStartupView(next)).toBe(4);
  expect(getStartupView({ ...next, startupView: "week" })).toBe("week");
});

it("falls back per field for invalid values", () => {
  expect(
    parsePreferences({
      version: 1,
      appearance: "purple",
      startupView: 7,
      lastView: "last",
      firstDayOfWeek: "friday",
      timeFormat: "13h",
      eventDuration: 45,
      vimEnabled: "yes",
    }),
  ).toEqual(DEFAULT_PREFERENCES);

  expect(parsePreferences({ version: 1, appearance: "dark", eventDuration: 15 })).toEqual({
    ...DEFAULT_PREFERENCES,
    appearance: "dark",
    eventDuration: 15,
  });
});

it("ignores unknown versions and malformed storage", () => {
  expect(parsePreferences({ version: 2, appearance: "dark" })).toEqual(DEFAULT_PREFERENCES);
  expect(parsePreferences(null)).toEqual(DEFAULT_PREFERENCES);
  expect(parsePreferences("dark")).toEqual(DEFAULT_PREFERENCES);

  localStorage.setItem(PREFERENCES_STORAGE_KEY, "{broken");
  expect(loadPreferences()).toEqual(DEFAULT_PREFERENCES);
});

it("keeps working when storage is unavailable", () => {
  vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
    throw new Error("denied");
  });
  vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
    throw new Error("denied");
  });

  expect(loadPreferences()).toEqual(DEFAULT_PREFERENCES);
  expect(() => savePreferences(DEFAULT_PREFERENCES)).not.toThrow();

  vi.restoreAllMocks();
});

it("leaves the sidebar layout key untouched", () => {
  localStorage.setItem("yellowey.sidebar.v1", '{"width":300}');
  savePreferences(DEFAULT_PREFERENCES);

  expect(localStorage.getItem("yellowey.sidebar.v1")).toBe('{"width":300}');
});
