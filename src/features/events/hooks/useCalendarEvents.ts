import { useCallback, useEffect, useRef, useState } from "react";

import type { CalendarEvent, CreateEventInput, UpdateEventInput } from "../event.types";
import type { EventRepository } from "../repositories/eventRepository";

import { errorMessage } from "../utils/errorMessage";
import { validateEvent } from "../utils/eventValidation";
import { applicationOperationLock } from "../../../shared/applicationOperationLock";

type LoadState =
  { status: "loading" } | { status: "ready" } | { status: "failed"; message: string };

export function useCalendarEvents(repository: EventRepository) {
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [loadState, setLoadState] = useState<LoadState>({ status: "loading" });
  const [subscriptionError, setSubscriptionError] = useState<string | null>(null);
  const queue = useRef<Promise<unknown>>(Promise.resolve());
  const pendingOperations = useRef(0);

  const isBusy = useCallback(() => pendingOperations.current > 0, []);

  const enqueue = useCallback(<T>(operation: () => Promise<T>): Promise<T> => {
    pendingOperations.current += 1;
    const previous = queue.current;

    const result = applicationOperationLock
      .run(() => previous.then(operation))
      .finally(() => {
        pendingOperations.current -= 1;
      });

    queue.current = result.catch(() => undefined);

    return result;
  }, []);

  const load = useCallback(
    () =>
      enqueue(async () => {
        setEvents(await repository.list());
        setLoadState({ status: "ready" });
      }).catch((error: unknown) => {
        setLoadState({
          status: "failed",
          message: errorMessage(error, "Unable to load events."),
        });
      }),
    [enqueue, repository],
  );

  useEffect(() => {
    let active = true;
    let unlisten: (() => void) | undefined;
    let loading = false;
    let reloadRequested = false;
    const refresh = () => {
      if (!active) return;
      if (loading) {
        reloadRequested = true;
        return;
      }
      loading = true;
      void load().finally(() => {
        loading = false;
        if (reloadRequested && active) {
          reloadRequested = false;
          refresh();
        }
      });
    };
    if (repository.subscribe) {
      void repository
        .subscribe(refresh)
        .then((cleanup) => {
          if (active) {
            unlisten = cleanup;
            setSubscriptionError(null);
            refresh();
          } else cleanup();
        })
        .catch(() => {
          if (active) {
            setSubscriptionError("Live calendar refresh is unavailable.");
            refresh();
          }
        });
    } else {
      refresh();
    }
    return () => {
      active = false;
      unlisten?.();
    };
  }, [load, repository]);

  const retry = useCallback(() => {
    setLoadState({ status: "loading" });
    void load();
  }, [load]);

  const createEvent = useCallback(
    (input: CreateEventInput) =>
      enqueue(async () => {
        const saved = await repository.create(validateEvent(input));
        setEvents((current) => [...current, saved]);
        return saved;
      }),
    [enqueue, repository],
  );

  const updateEvent = useCallback(
    (id: string, input: UpdateEventInput) =>
      enqueue(async () => {
        const saved = await repository.update(id, validateEvent(input));
        setEvents((current) => current.map((event) => (event.id === id ? saved : event)));
        return saved;
      }),
    [enqueue, repository],
  );

  const deleteEvent = useCallback(
    (id: string) =>
      enqueue(async () => {
        await repository.delete(id);
        setEvents((current) => current.filter((event) => event.id !== id));
      }),
    [enqueue, repository],
  );

  return {
    events,
    loadState,
    subscriptionError,
    retry,
    createEvent,
    updateEvent,
    deleteEvent,
    isBusy,
  };
}
