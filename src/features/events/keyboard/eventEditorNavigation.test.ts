import { describe, expect, it } from "vitest";

import { getNextEditorField } from "./eventEditorNavigation";
import type { EditorDirection, EventEditorField } from "./eventEditorNavigation";

const ALL_FIELDS: readonly EventEditorField[] = [
  "title",
  "calendar",
  "startTime",
  "endTime",
  "startDate",
  "endDate",
  "allDay",
  "location",
  "description",
  "cancel",
  "save",
];

function available(...excluded: EventEditorField[]): ReadonlySet<EventEditorField> {
  return new Set(ALL_FIELDS.filter((field) => !excluded.includes(field)));
}

describe("eventEditorNavigation", () => {
  const horizontalCases: readonly [EventEditorField, EditorDirection, EventEditorField][] = [
    ["startTime", "right", "endTime"],
    ["endTime", "left", "startTime"],
    ["startDate", "right", "endDate"],
    ["endDate", "left", "startDate"],
    ["cancel", "right", "save"],
    ["save", "left", "cancel"],
  ];

  it.each(horizontalCases)("moves from %s %s to %s", (current, direction, expected) => {
    expect(getNextEditorField(current, direction, available())).toBe(expected);
  });

  const verticalCases: readonly [EventEditorField, EditorDirection, EventEditorField][] = [
    ["title", "down", "calendar"],
    ["calendar", "down", "startTime"],
    ["startTime", "down", "startDate"],
    ["endTime", "down", "endDate"],
    ["startDate", "down", "allDay"],
    ["endDate", "up", "endTime"],
    ["allDay", "up", "startDate"],
    ["allDay", "down", "location"],
    ["location", "down", "description"],
    ["description", "down", "cancel"],
    ["save", "up", "description"],
    ["calendar", "up", "title"],
  ];

  it.each(verticalCases)("moves from %s %s to %s", (current, direction, expected) => {
    expect(getNextEditorField(current, direction, available())).toBe(expected);
  });

  it.each([
    ["title", "up"],
    ["title", "left"],
    ["title", "right"],
    ["cancel", "down"],
    ["save", "down"],
    ["save", "right"],
    ["startTime", "left"],
    ["endTime", "right"],
  ] as const)("stays on %s at the %s boundary", (current, direction) => {
    expect(getNextEditorField(current, direction, available())).toBe(current);
  });

  it("skips the disabled calendar selector", () => {
    expect(getNextEditorField("title", "down", available("calendar"))).toBe("startTime");
  });

  it("skips hidden time fields for all-day events", () => {
    const fields = available("startTime", "endTime");

    expect(getNextEditorField("calendar", "down", fields)).toBe("startDate");

    expect(getNextEditorField("startDate", "up", fields)).toBe("calendar");
  });

  it("skips both disabled calendar and hidden time fields", () => {
    expect(getNextEditorField("title", "down", available("calendar", "startTime", "endTime"))).toBe(
      "startDate",
    );
  });

  it("falls back to the available column in the next row", () => {
    expect(getNextEditorField("endTime", "down", available("endDate"))).toBe("startDate");
  });

  it("does not navigate to a disabled save button", () => {
    expect(getNextEditorField("cancel", "right", available("save"))).toBe("cancel");
  });

  it("does not wrap horizontal navigation into another row", () => {
    expect(getNextEditorField("startTime", "right", available("endTime"))).toBe("startTime");
  });

  it("keeps the current field when no destination is available", () => {
    expect(getNextEditorField("title", "down", new Set(["title"]))).toBe("title");
  });
});
