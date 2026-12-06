import { useLayoutEffect, useRef, useCallback } from "react";
import type { KeyboardEvent, PointerEvent, RefObject } from "react";

import { clampSidebarWidth, SIDEBAR_WIDTH } from "./sidebarLayout";

interface AppShellSidebarResizeProps {
  shellRef: RefObject<HTMLDivElement | null>;
  width: number;
  disabled?: boolean;
  onResize: (width: number) => void;
  onResizingChange?: (resizing: boolean) => void;
}

interface ResizeSession {
  pointerId: number;
  startX: number;
  startWidth: number;
  currentWidth: number;
  element: HTMLDivElement;
}

export function AppShellSidebarResize({
  shellRef,
  width,
  disabled,
  onResize,
  onResizingChange,
}: AppShellSidebarResizeProps) {
  const sessionRef = useRef<ResizeSession | null>(null);

  const finish = useCallback(
    (commit: boolean) => {
      const session = sessionRef.current;

      if (!session) {
        return;
      }

      sessionRef.current = null;
      onResizingChange?.(false);

      const nextWidth = commit ? session.currentWidth : session.startWidth;

      shellRef.current?.style.setProperty("--sidebar-width", `${nextWidth}px`);

      shellRef.current?.removeAttribute("data-sidebar-resizing");

      session.element.setAttribute("aria-valuenow", String(nextWidth));

      if (session.element.hasPointerCapture(session.pointerId)) {
        session.element.releasePointerCapture(session.pointerId);
      }

      if (commit) {
        onResize(nextWidth);
      }
    },
    [shellRef, onResize, onResizingChange],
  );

  useLayoutEffect(() => {
    if (disabled) {
      finish(false);
    }
  }, [disabled, finish]);

  useLayoutEffect(() => {
    function cancel() {
      finish(false);
    }

    function handleVisibility() {
      if (document.hidden) {
        cancel();
      }
    }

    function handleKeyDown(event: globalThis.KeyboardEvent) {
      if (event.key === "Escape" && sessionRef.current) {
        event.preventDefault();
        cancel();
      }
    }

    window.addEventListener("blur", cancel);
    window.addEventListener("resize", cancel);
    window.addEventListener("keydown", handleKeyDown, true);

    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      window.removeEventListener("blur", cancel);
      window.removeEventListener("resize", cancel);
      window.removeEventListener("keydown", handleKeyDown, true);

      document.removeEventListener("visibilitychange", handleVisibility);

      cancel();
    };
  }, [finish]);

  function handlePointerDown(event: PointerEvent<HTMLDivElement>) {
    if (disabled || event.button !== 0 || !event.isPrimary || sessionRef.current) {
      return;
    }

    event.preventDefault();

    sessionRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startWidth: width,
      currentWidth: width,
      element: event.currentTarget,
    };

    event.currentTarget.setPointerCapture(event.pointerId);

    shellRef.current?.setAttribute("data-sidebar-resizing", "true");
    onResizingChange?.(true);
  }

  function handlePointerMove(event: PointerEvent<HTMLDivElement>) {
    const session = sessionRef.current;

    if (!session || session.pointerId !== event.pointerId) {
      return;
    }

    session.currentWidth = clampSidebarWidth(session.startWidth + event.clientX - session.startX);

    shellRef.current?.style.setProperty("--sidebar-width", `${session.currentWidth}px`);

    event.currentTarget.setAttribute("aria-valuenow", String(session.currentWidth));
  }

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (disabled) {
      return;
    }

    let next: number;

    switch (event.key) {
      case "ArrowLeft":
        next = width - SIDEBAR_WIDTH.step;
        break;

      case "ArrowRight":
        next = width + SIDEBAR_WIDTH.step;
        break;

      case "Home":
        next = SIDEBAR_WIDTH.min;
        break;

      case "End":
        next = SIDEBAR_WIDTH.max;
        break;

      case "Escape":
        finish(false);
        return;

      default:
        return;
    }

    event.preventDefault();
    onResize(next);
  }

  return (
    <div
      className="app-shell__sidebar-resize"
      role="separator"
      aria-label="Resize sidebar"
      aria-orientation="vertical"
      aria-controls="app-sidebar"
      aria-valuemin={SIDEBAR_WIDTH.min}
      aria-valuemax={SIDEBAR_WIDTH.max}
      aria-valuenow={width}
      aria-disabled={disabled || undefined}
      tabIndex={disabled ? -1 : 0}
      data-keyboard-ignore
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={(event) => {
        if (sessionRef.current?.pointerId === event.pointerId) {
          finish(true);
        }
      }}
      onPointerCancel={() => finish(false)}
      onLostPointerCapture={() => finish(false)}
      onDoubleClick={() => {
        if (!disabled) {
          onResize(SIDEBAR_WIDTH.default);
        }
      }}
      onKeyDown={handleKeyDown}
    />
  );
}
