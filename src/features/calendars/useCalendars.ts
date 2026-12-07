import { useCallback, useEffect, useMemo, useState } from "react";
import type { Calendar, CalendarUpdate } from "./calendar.types";
import type { CalendarRepository } from "./calendarRepository";

export function useCalendars(repository: CalendarRepository) {
  const [calendars, setCalendars] = useState<Calendar[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const visibleCalendarIds = useMemo(
    () => new Set(calendars.filter((calendar) => calendar.visible).map((calendar) => calendar.id)),
    [calendars],
  );

  useEffect(() => {
    let active = true;
    const refresh = () =>
      repository.list().then(
        (loaded) => {
          if (active) {
            setCalendars(loaded);
            setLoading(false);
            setError(null);
          }
        },
        (reason: unknown) => {
          if (active) {
            setError(reason instanceof Error ? reason.message : "Unable to load calendars.");
            setLoading(false);
          }
        },
      );
    void refresh();
    let unlisten: (() => void) | undefined;
    const subscription = repository.subscribe?.(() => void refresh());
    if (subscription) {
      void subscription
        .then((cleanup) => {
          if (active) unlisten = cleanup;
          else cleanup();
        })
        .catch(() => undefined);
    }
    return () => {
      active = false;
      unlisten?.();
    };
  }, [repository]);

  const update = useCallback(
    async (change: CalendarUpdate) => {
      try {
        const saved = await repository.updatePresentation(change);
        setCalendars((current) =>
          current.map((calendar) =>
            calendar.id === saved.id
              ? saved
              : change.isDefault
                ? { ...calendar, isDefault: false }
                : calendar,
          ),
        );
        setError(null);
        return true;
      } catch {
        setError("Unable to update calendar settings.");
        return false;
      }
    },
    [repository],
  );
  const create = useCallback(
    async (name: string, color: string) => {
      try {
        const calendar = await repository.createLocal(name.trim(), color);
        setCalendars((current) => [...current, calendar]);
        setError(null);
        return true;
      } catch {
        setError("Unable to add a local calendar.");
        return false;
      }
    },
    [repository],
  );

  const updateLocal = useCallback(
    async (change: CalendarUpdate) => {
      try {
        const calendar = await repository.updateLocal(change);
        setCalendars((current) =>
          current.map((item) =>
            item.id === calendar.id
              ? calendar
              : change.isDefault
                ? { ...item, isDefault: false }
                : item,
          ),
        );
        setError(null);
        return true;
      } catch {
        setError("Unable to update this calendar.");
        return false;
      }
    },
    [repository],
  );

  const deleteLocal = useCallback(
    async (id: string) => {
      try {
        await repository.deleteLocal(id);
        setCalendars(await repository.list());
        setError(null);
        return true;
      } catch {
        setError("Unable to delete this calendar.");
        return false;
      }
    },
    [repository],
  );

  return {
    calendars,
    visibleCalendarIds,
    update,
    create,
    updateLocal,
    deleteLocal,
    error,
    loading,
  };
}
