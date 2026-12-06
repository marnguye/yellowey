import { useEffect, useRef } from "react";
import type { RefObject } from "react";

import { createClickSuppressor } from "../utils/calendarClickSuppressor";
import type { CalendarDragHandler, CalendarDragPhase } from "../utils/calendarGesture.types";
import { LONG_PRESS_MS } from "../utils/calendarGestureConfig";
import { decideGesture } from "../utils/calendarGestureMachine";
import { getGestureTarget, getManipulation, isReservedStart } from "../utils/calendarGestureTarget";
import { createEdgePager } from "../utils/calendarEdgePaging";
import { createCalendarPagerController } from "../utils/calendarPagerController";
import { attachGestureListeners } from "../utils/calendarGestureListeners";
import { settleGesture } from "../utils/calendarGestureRelease";
import { createGesture, trackGesture } from "../utils/calendarGestureSession";
import type { CalendarGesture as Gesture } from "../utils/calendarGestureSession";

export { LONG_PRESS_MS };
export interface GestureHandlers {
  onSwipe: (direction: -1 | 1) => void;
  onTap: (target: HTMLElement, clientY: number) => void;
  onLongPress: (target: HTMLElement, clientY: number, clientX: number) => void;
  onDrag?: CalendarDragHandler;
}

export function useCalendarGestures(ref: RefObject<HTMLElement | null>, handlers: GestureHandlers) {
  const handlersRef = useRef(handlers);

  useEffect(() => {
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
        clicks.suppress();
      }

      if (current?.phase === "manipulating") {
        edge.stop();
        pager.finish();
        emit(current, "cancel");
        clicks.suppress();
      }
    }

    function handleDown(event: PointerEvent) {
      const source = event.target instanceof Element ? event.target : null;

      if (!source || !root!.contains(source)) {
        if (event.pointerType !== "mouse") {
          cancel();
        }

        return;
      }

      clicks.clear();
      pager.finish();

      if (event.pointerType === "mouse" && event.button !== 0) {
        return;
      }

      if (event.isPrimary) {
        pointers.clear();
      }

      pointers.add(event.pointerId);

      const touch = event.pointerType !== "mouse";
      if (pointers.size > 1 || isReservedStart(source, event)) {
        cancel();
        return;
      }

      const target = getGestureTarget(source);
      const position = { x: event.clientX, y: event.clientY };
      const manipulation = handlersRef.current.onDrag ? getManipulation(target, position) : null;

      if (!touch && !manipulation) {
        return;
      }

      const current = createGesture(event, target, manipulation);
      gesture = current;

      if (touch && manipulation?.kind.startsWith("resize") !== true) {
        current.timer = window.setTimeout(() => {
          if (gesture === current && current.target) {
            current.phase = "armed";
            current.target.setAttribute("data-armed", "true");
          }
        }, LONG_PRESS_MS);
      }
    }

    function handleMove(event: PointerEvent) {
      const current = gesture;

      if (!current || event.pointerId !== current.id) {
        return;
      }

      trackGesture(current, event);

      const dx = current.position.x - current.origin.x;

      if (current.phase === "pending" || current.phase === "armed") {
        const decision = decideGesture({
          pointerType: current.pointerType,
          armed: current.phase === "armed",
          manipulable: current.manipulation !== null,
          immediate: current.manipulation?.kind.startsWith("resize") ?? false,
          dx,
          dy: current.position.y - current.origin.y,
        });

        if (decision === "wait") {
          return;
        }

        window.clearTimeout(current.timer);
        current.target?.removeAttribute("data-armed");

        if (decision === "abandon") {
          release();
          clicks.suppress();
          return;
        }

        current.phase = decision === "swipe" ? "swiping" : "manipulating";

        if (decision === "manipulate") {
          emit(current, "start");
          edge.update(current.position.x);
          return;
        }
      }

      if (current.phase === "swiping") {
        pager.drag(dx);
      } else {
        edge.update(current.position.x);

        if (!edge.isPaging()) {
          emit(current, "move");
        }
      }
    }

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

      settleGesture(current, event.timeStamp, handlersRef.current, pager, clicks);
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

    const detach = attachGestureListeners(root, {
      down: handleDown,
      move: handleMove,
      up: handleUp,
      cancel: handleCancel,
      interrupt,
      escape: cancel,
      current: () => gesture,
    });

    return () => {
      cancel();
      edge.stop();
      pager.reset();
      clicks.clear();
      detach();
    };
  }, [ref]);
}
