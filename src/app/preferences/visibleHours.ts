export interface VisibleHours {
  fullDay: boolean;
  startHour: number;
  endHour: number;
}

export const DEFAULT_VISIBLE_HOURS: VisibleHours = {
  fullDay: true,
  startHour: 6,
  endHour: 24,
};

function isHour(value: unknown, min: number, max: number): value is number {
  return typeof value === "number" && Number.isInteger(value) && value >= min && value <= max;
}

export function parseVisibleHours(value: unknown): VisibleHours {
  if (
    typeof value !== "object" ||
    value === null ||
    !("fullDay" in value) ||
    !("startHour" in value) ||
    !("endHour" in value)
  ) {
    return { ...DEFAULT_VISIBLE_HOURS };
  }

  const { fullDay, startHour, endHour } = value;

  if (
    typeof fullDay !== "boolean" ||
    !isHour(startHour, 0, 23) ||
    !isHour(endHour, 1, 24) ||
    startHour >= endHour
  ) {
    return { ...DEFAULT_VISIBLE_HOURS };
  }

  return { fullDay, startHour, endHour };
}
