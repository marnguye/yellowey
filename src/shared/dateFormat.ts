import { isCalendarDate } from "./calendarDate";

export type DateFormat = "DD.MM.YYYY" | "YYYY-MM-DD";

export const DATE_FORMATS: readonly DateFormat[] = ["DD.MM.YYYY", "YYYY-MM-DD"];

export function formatCalendarDate(value: string, format: DateFormat): string {
  if (!isCalendarDate(value)) throw new Error("Invalid calendar date.");
  const [year, month, day] = value.split("-");
  return format === "DD.MM.YYYY" ? `${day}.${month}.${year}` : value;
}

export function parseFormattedDate(value: string, format: DateFormat): string | null {
  const match =
    format === "DD.MM.YYYY"
      ? /^(\d{2})\.(\d{2})\.(\d{4})$/.exec(value)
      : /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return null;
  const iso = format === "DD.MM.YYYY" ? `${match[3]}-${match[2]}-${match[1]}` : value;
  return isCalendarDate(iso) ? iso : null;
}

export function formatLocalDate(date: Date, format: DateFormat): string {
  const year = String(date.getFullYear()).padStart(4, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return formatCalendarDate(`${year}-${month}-${day}`, format);
}
