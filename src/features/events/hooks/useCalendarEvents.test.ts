import { act, cleanup, renderHook } from "@testing-library/react";

import { afterEach, describe, expect, it } from "vitest";

import { useCalendarEvents } from "./useCalendarEvents";

afterEach(cleanup);

const validEvent = {
  title: "Project meeting",
  startsAt: "2026-12-17T09:00:00.000Z",
  endsAt: "2026-12-17T10:00:00.000Z",
};

describe("useCalendarEvents", () => {
  it("starts with an empty collection", () => {
    const { result } = renderHook(useCalendarEvents);

    expect(result.current.events).toEqual([]);
  });

  it("creates an event with a unique identifier", () => {
    const { result } = renderHook(useCalendarEvents);

    act(() => {
      result.current.createEvent(validEvent);
      result.current.createEvent(validEvent);
    });

    expect(result.current.events).toHaveLength(2);

    expect(result.current.events[0].id).not.toBe(result.current.events[1].id);
  });

  it("normalizes the event title", () => {
    const { result } = renderHook(useCalendarEvents);

    act(() => {
      result.current.createEvent({
        ...validEvent,
        title: "  Project meeting  ",
      });
    });

    expect(result.current.events[0].title).toBe("Project meeting");
  });

  it("updates an existing event without changing its id", () => {
    const { result } = renderHook(useCalendarEvents);

    act(() => {
      result.current.createEvent(validEvent);
    });

    const id = result.current.events[0].id;

    act(() => {
      result.current.updateEvent(id, {
        ...validEvent,
        title: "Updated meeting",
      });
    });

    expect(result.current.events[0]).toEqual({
      ...validEvent,
      id,
      title: "Updated meeting",
    });
  });

  it("deletes an existing event", () => {
    const { result } = renderHook(useCalendarEvents);

    act(() => {
      result.current.createEvent(validEvent);
    });

    const id = result.current.events[0].id;

    act(() => {
      result.current.deleteEvent(id);
    });

    expect(result.current.events).toEqual([]);
  });

  it("rejects an empty event title", () => {
    const { result } = renderHook(useCalendarEvents);

    expect(() => {
      result.current.createEvent({
        ...validEvent,
        title: " ",
      });
    }).toThrow("Event title is required.");

    expect(result.current.events).toEqual([]);
  });

  it("rejects invalid date ranges", () => {
    const { result } = renderHook(useCalendarEvents);

    expect(() => {
      result.current.createEvent({
        ...validEvent,
        endsAt: validEvent.startsAt,
      });
    }).toThrow("End time must be after start time.");
  });

  it("rejects malformed timestamps before changing application state", () => {
    const { result } = renderHook(useCalendarEvents);

    expect(() =>
      result.current.createEvent({
        ...validEvent,
        startsAt: "2026-02-30T09:00:00Z",
      }),
    ).toThrow("Invalid event date or time.");
    expect(result.current.events).toEqual([]);
  });

  it("leaves the event unchanged when an update fails validation", () => {
    const { result } = renderHook(useCalendarEvents);

    act(() => {
      result.current.createEvent(validEvent);
    });
    const original = result.current.events[0];

    expect(() =>
      result.current.updateEvent(original.id, {
        ...validEvent,
        title: "Invalid update",
        endsAt: validEvent.startsAt,
      }),
    ).toThrow("End time must be after start time.");
    expect(result.current.events).toEqual([original]);
  });
});
