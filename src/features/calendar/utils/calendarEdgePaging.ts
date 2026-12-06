export const EDGE_PAGING = {
  zone: 40,
  dwellMs: 500,
  repeatMs: 800,
} as const;

interface EdgeBounds {
  left: number;
  right: number;
}

interface EdgePagerOptions {
  getBounds: () => EdgeBounds;
  page: (direction: -1 | 1, done: () => void) => void;
}

export function getEdgeDirection(x: number, { left, right }: EdgeBounds): -1 | 0 | 1 {
  if (x <= left + EDGE_PAGING.zone) {
    return -1;
  }

  return x >= right - EDGE_PAGING.zone ? 1 : 0;
}

export function createEdgePager({ getBounds, page }: EdgePagerOptions) {
  let timer: number | undefined;
  let side: -1 | 0 | 1 = 0;
  let paging = false;

  function schedule(delay: number) {
    timer = window.setTimeout(() => {
      if (side === 0) {
        return;
      }

      paging = true;
      page(side, () => {
        paging = false;

        if (side !== 0) {
          schedule(EDGE_PAGING.repeatMs);
        }
      });
    }, delay);
  }

  function update(x: number) {
    const next = getEdgeDirection(x, getBounds());

    if (next === side) {
      return;
    }

    window.clearTimeout(timer);
    side = next;

    if (next !== 0 && !paging) {
      schedule(EDGE_PAGING.dwellMs);
    }
  }

  function stop() {
    window.clearTimeout(timer);
    side = 0;
  }

  return { update, stop, isPaging: () => paging };
}
