import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { createMemoryCalendarRepository } from "./memoryCalendarRepository";
import { useCalendars } from "./useCalendars";

afterEach(cleanup);

describe("useCalendars", () => {
  it("loads calendars from the repository instead of fabricating Personal", async () => {
    const repository = createMemoryCalendarRepository();
    const { result } = renderHook(() => useCalendars(repository));

    expect(result.current.calendars).toEqual([]);
    expect(result.current.loading).toBe(true);
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.calendars[0]).toMatchObject({ id: "local-personal", name: "Personal" });
  });

  it("exposes calendar initialization errors and clears them on a successful refresh", async () => {
    const repository = createMemoryCalendarRepository();
    let notify: (() => void) | undefined;
    repository.subscribe = (onChange) => {
      notify = onChange;
      return Promise.resolve(() => undefined);
    };
    const list = vi
      .spyOn(repository, "list")
      .mockRejectedValueOnce(new Error("Unable to access the event database."));
    const { result } = renderHook(() => useCalendars(repository));

    await waitFor(() => expect(result.current.error).toBe("Unable to access the event database."));
    expect(result.current.calendars).toEqual([]);
    list.mockResolvedValueOnce(await createMemoryCalendarRepository().list());
    act(() => notify?.());
    await waitFor(() => expect(result.current.error).toBeNull());
  });
});
