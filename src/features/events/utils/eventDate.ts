import { isCalendarDate } from "../../../shared/calendarDate";

const TIME_PATTERN = /^(?:[01]\d|2[0-3]):[0-5]\d$/;
const TIMESTAMP_PATTERN =
  /^\d{4}-\d{2}-\d{2}T(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d{1,3})?(?:Z|[+-](?:0\d|1[0-4]):[0-5]\d)$/;

export function isIsoTimestamp(value: string): boolean {
  const offset = value.match(/([+-])(\d{2}):(\d{2})$/);
  const offsetHour = offset ? Number(offset[2]) : 0;
  const offsetMinute = offset ? Number(offset[3]) : 0;

  return (
    TIMESTAMP_PATTERN.test(value) &&
    isCalendarDate(value.slice(0, 10)) &&
    (!offset || offsetHour < 14 || (offsetHour === 14 && offsetMinute === 0)) &&
    Number.isFinite(Date.parse(value))
  );
}

export function localDateTimeToIso(date: string, time: string): string {
  if (!isCalendarDate(date) || !TIME_PATTERN.test(time)) {
    throw new Error("Enter a valid date and time.");
  }

  const [year, month, day] = date.split("-").map(Number);
  const [hour, minute] = time.split(":").map(Number);
  const wallDate = new Date(0);
  wallDate.setUTCFullYear(year, month - 1, day);
  wallDate.setUTCHours(hour, minute, 0, 0);
  const wallTime = wallDate.getTime();
  const offsets = new Set<number>();

  for (let hours = -36; hours <= 36; hours += 6) {
    offsets.add(new Date(wallTime + hours * 60 * 60 * 1000).getTimezoneOffset());
  }

  const candidates = [...offsets]
    .map((offset) => wallTime + offset * 60 * 1000)
    .filter((timestamp) => {
      const candidate = new Date(timestamp);

      return (
        candidate.getFullYear() === year &&
        candidate.getMonth() === month - 1 &&
        candidate.getDate() === day &&
        candidate.getHours() === hour &&
        candidate.getMinutes() === minute
      );
    });

  if (candidates.length === 0) {
    throw new Error("This local time does not exist because of a daylight saving change.");
  }

  if (candidates.length > 1) {
    throw new Error("This local time occurs twice because of a daylight saving change.");
  }

  return new Date(candidates[0]).toISOString();
}

export function addCalendarDays(value: string, days: number): string {
  if (!isCalendarDate(value)) {
    throw new Error("Invalid calendar date.");
  }

  const date = new Date(`${value}T00:00:00.000Z`);

  date.setUTCDate(date.getUTCDate() + days);

  return date.toISOString().slice(0, 10);
}

export function calendarDaysBetween(from: string, to: string): number {
  if (!isCalendarDate(from) || !isCalendarDate(to)) {
    throw new Error("Invalid calendar date.");
  }

  return (Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000;
}
