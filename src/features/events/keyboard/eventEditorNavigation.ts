export type EventEditorField =
  | "title"
  | "calendar"
  | "startTime"
  | "endTime"
  | "startDate"
  | "endDate"
  | "allDay"
  | "location"
  | "description"
  | "cancel"
  | "save";

export type EditorDirection = "left" | "right" | "up" | "down";

interface FieldPosition {
  id: EventEditorField;
  row: number;
  column: number;
}

const FIELDS: readonly FieldPosition[] = [
  { id: "title", row: 0, column: 0 },
  { id: "calendar", row: 1, column: 0 },
  { id: "startTime", row: 2, column: 0 },
  { id: "endTime", row: 2, column: 1 },
  { id: "startDate", row: 3, column: 0 },
  { id: "endDate", row: 3, column: 1 },
  { id: "allDay", row: 4, column: 0 },
  { id: "location", row: 5, column: 0 },
  { id: "description", row: 6, column: 0 },
  { id: "cancel", row: 7, column: 0 },
  { id: "save", row: 7, column: 1 },
];

export function getNextEditorField(
  current: EventEditorField,
  direction: EditorDirection,
  available: ReadonlySet<EventEditorField>,
): EventEditorField {
  const origin = FIELDS.find((field) => field.id === current);

  if (!origin) {
    return current;
  }

  const candidates = FIELDS.filter((field) => {
    if (!available.has(field.id)) {
      return false;
    }

    switch (direction) {
      case "left":
        return field.row === origin.row && field.column < origin.column;
      case "right":
        return field.row === origin.row && field.column > origin.column;
      case "up":
        return field.row < origin.row;
      case "down":
        return field.row > origin.row;
    }
  });

  candidates.sort((a, b) => {
    const rowDistance = Math.abs(a.row - origin.row) - Math.abs(b.row - origin.row);

    const columnDistance = Math.abs(a.column - origin.column) - Math.abs(b.column - origin.column);

    return rowDistance || columnDistance;
  });

  return candidates[0]?.id ?? current;
}
