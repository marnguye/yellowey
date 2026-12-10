import { useEffect, useLayoutEffect, useRef } from "react";
import type { RefObject } from "react";

import { createClickSuppressor } from "../utils/calendarClickSuppressor";
import type { CalendarDragPhase, CalendarGestureHandlers } from "../utils/calendarGesture.types";
import { LONG_PRESS_MS } from "../utils/calendarGestureConfig";
import { createEdgePager } from "../utils/calendarEdgePaging";
import { createCalendarPagerController } from "../utils/calendarPagerController";
import { attachGestureListeners } from "../utils/calendarGestureListeners";
import { createCalendarGesturePointerHandlers } from "../utils/calendarGesturePointerHandlers";
import { settleGesture } from "../utils/calendarGestureRelease";
import { attachCalendarWheelPaging } from "../utils/calendarWheelPaging";
import { trackGesture } from "../utils/calendarGestureSession";
import type { CalendarGesture as Gesture } from "../utils/calendarGestureSession";

export type { CalendarGestureHandlers as GestureHandlers } from "../utils/calendarGesture.types";
export { LONG_PRESS_MS };

export function useCalendarGestures(
  ref: RefObject<HTMLElement | null>,
  handlers: CalendarGestureHandlers,
) {
  const handlersRef = useRef(handlers);

  useLayoutEffect(() => {
    handlersRef.current = handlers;
  });

  useEffect(() => {
    const root = ref.current;

    if (!root) {
      return;
    }

    const clicks = createClickSuppressor(root);
    const pager = createCalendarPagerController(root);
    const pointers = new Set<number>();
    let gesture: Gesture | null = null;

    const edge = createEdgePager({
      getBounds: () => root.getBoundingClientRect(),
      page: (direction, done) =>
        pager.slide(direction, handlersRef.current.onSwipe, () => {
          done();

          if (gesture?.phase === "manipulating") {
            emit(gesture, "move");
          }
        }),
    });
    const canNavigate = () => handlersRef.current.navigationEnabled !== false;
    const wheel = attachCalendarWheelPaging({
      root,
      pager,
      canNavigate,
      isPointerActive: () => gesture !== null,
      onNavigationStart: () => handlersRef.current.onNavigationStart?.(),
      onSwipe: (direction, count) => {
        if (canNavigate()) handlersRef.current.onSwipe(direction, count);
      },
    });

    function emit(current: Gesture, phase: CalendarDragPhase) {
      if (current.manipulation) {
        handlersRef.current.onDrag?.(phase, {
          ...current.manipulation,
          position: current.position,
        });
      }
    }

    function release() {
      const current = gesture;
      gesture = null;
      window.clearTimeout(current?.timer);
      current?.target?.removeAttribute("data-armed");

      return current;
    }

    function cancel() {
      const current = release();

      if (current?.phase === "swiping") {
        pager.release(0, 0, handlersRef.current.onSwipe);
        if (current.pointerType === "pan") clicks.suppressAuxClick();
        else clicks.suppress();
      }

      if (current?.phase === "manipulating") {
        edge.stop();
        pager.finish();
        emit(current, "cancel");
        clicks.suppress();
      }
    }

    const pointer = createCalendarGesturePointerHandlers({
      root,
      handlers: handlersRef,
      pointers,
      pager,
      clicks,
      edge,
      wheel,
      canNavigate,
      getGesture: () => gesture,
      setGesture: (current) => {
        gesture = current;
      },
      release,
      cancel,
      emit,
    });

    function handleUp(event: PointerEvent) {
      pointers.delete(event.pointerId);

      if (!gesture || event.pointerId !== gesture.id) {
        return;
      }

      trackGesture(gesture, event);

      const current = release()!;

      if (current.phase === "manipulating") {
        const paging = edge.isPaging();

        edge.stop();
        clicks.suppress();

        if (paging) {
          pager.finish();
        }

        emit(current, paging ? "cancel" : "end");
        return;
      }

      if (current.phase === "swiping" && !canNavigate()) {
        clicks.suppress();
        pager.release(0, 0, handlersRef.current.onSwipe);
        return;
      }

      if (current.pointerType === "pan" && current.phase !== "swiping") {
        clicks.suppressAuxClick();
        return;
      }

      settleGesture(
        current,
        event.timeStamp,
        {
          ...handlersRef.current,
          onSwipe: (direction, count) => {
            if (canNavigate()) handlersRef.current.onSwipe(direction, count);
          },
        },
        pager,
        clicks,
      );
    }

    function handleCancel(event: PointerEvent) {
      pointers.delete(event.pointerId);

      if (gesture?.id === event.pointerId) {
        cancel();
      }
    }

    function interrupt() {
      pointers.clear();
      cancel();
    }

    function handlePinchStart() {
      wheel.cancel();
      interrupt();
      clicks.suppress();
    }

    function handlePinchEnd() {
      clicks.suppress();
    }

    root.addEventListener("calendar:pinch-start", handlePinchStart);
    root.addEventListener("calendar:pinch-end", handlePinchEnd);

    const detach = attachGestureListeners(root, {
      down: (event) => {
        if (root.dataset.pinchActive === "true") return;
        pointer.down(event);
      },
      move: (event) => {
        if (root.dataset.pinchActive === "true") return;
        pointer.move(event);
      },
      up: handleUp,
      cancel: handleCancel,
      interrupt,
      escape: cancel,
      current: () => gesture,
    });

    return () => {
      root.removeEventListener("calendar:pinch-start", handlePinchStart);

      root.removeEventListener("calendar:pinch-end", handlePinchEnd);

      detach();
      cancel();
      edge.stop();
      wheel.dispose();
      pager.reset();
      clicks.clear();
    };
  }, [ref]);
}
