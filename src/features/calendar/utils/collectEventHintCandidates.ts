export interface EventHintCandidate {
  eventId: string;
  date: string;
}

interface VisibleRect {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

function intersect(first: VisibleRect, second: VisibleRect): VisibleRect {
  return {
    left: Math.max(first.left, second.left),
    right: Math.min(first.right, second.right),
    top: Math.max(first.top, second.top),
    bottom: Math.min(first.bottom, second.bottom),
  };
}

function hasReadableHint(element: DOMRect, visible: VisibleRect): boolean {
  const hint = {
    left: element.right - 24,
    right: element.right,
    top: element.top,
    bottom: element.top + 14,
  };
  const clipped = intersect(visible, hint);

  return clipped.right - clipped.left >= 24 && clipped.bottom - clipped.top >= 14;
}

function isUnobscured(element: HTMLElement, rect: DOMRect): boolean {
  if (typeof document.elementFromPoint !== "function") {
    return true;
  }

  const top = document.elementFromPoint(rect.right - 12, rect.top + 7);

  return top === null || top === element || element.contains(top);
}

function isVisible(element: HTMLElement, root: HTMLElement): boolean {
  const rect = element.getBoundingClientRect();
  let visible: VisibleRect = rect;

  if (rect.width <= 0 || rect.height <= 0) {
    return false;
  }

  visible = intersect(visible, root.getBoundingClientRect());
  visible = intersect(visible, {
    left: 0,
    top: 0,
    right: window.innerWidth,
    bottom: window.innerHeight,
  });

  let current: HTMLElement | null = element;

  while (current) {
    const style = window.getComputedStyle(current);

    if (
      style.display === "none" ||
      style.visibility === "hidden" ||
      style.visibility === "collapse" ||
      (current === element && style.pointerEvents === "none") ||
      (style.opacity !== "" && Number(style.opacity) === 0) ||
      current.inert ||
      current.hasAttribute("inert") ||
      current.getAttribute("aria-hidden") === "true"
    ) {
      return false;
    }

    if (current !== element) {
      const clipsX = /(auto|scroll|hidden|clip)/.test(style.overflowX);
      const clipsY = /(auto|scroll|hidden|clip)/.test(style.overflowY);

      if (clipsX || clipsY) {
        const bounds = current.getBoundingClientRect();
        visible = intersect(visible, {
          left: clipsX ? bounds.left : visible.left,
          right: clipsX ? bounds.right : visible.right,
          top: clipsY ? bounds.top : visible.top,
          bottom: clipsY ? bounds.bottom : visible.bottom,
        });
      }
    }

    if (current === root) {
      break;
    }

    current = current.parentElement;
  }

  return hasReadableHint(rect, visible) && isUnobscured(element, rect);
}

export function collectEventHintCandidates(root: HTMLElement): EventHintCandidate[] {
  const pages = root.querySelectorAll<HTMLElement>('[data-pager-visible="true"]');
  const current = root.querySelectorAll<HTMLElement>("[data-pager-current]");
  const scopes: ParentNode[] =
    pages.length > 0 ? [...pages] : current.length > 0 ? [...current] : [root];

  const candidates = new Map<string, EventHintCandidate>();

  for (const scope of scopes) {
    for (const element of scope.querySelectorAll<HTMLButtonElement>(
      'button[data-gesture="event"][data-event-id][data-date]',
    )) {
      const { eventId, date } = element.dataset;

      if (
        !eventId ||
        !date ||
        element.disabled ||
        element.getAttribute("aria-disabled") === "true" ||
        candidates.has(eventId) ||
        !isVisible(element, root)
      ) {
        continue;
      }

      candidates.set(eventId, { eventId, date });
    }
  }

  return [...candidates.values()];
}
