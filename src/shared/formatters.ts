export type TimeFormat = "24h" | "12h";

export const shortDateFormatter = new Intl.DateTimeFormat("en", { month: "short", day: "numeric" });

export const fullDateFormatter = new Intl.DateTimeFormat("en", { dateStyle: "full" });

export function formatMinute(minute: number): string {
  const hours = String(Math.floor(minute / 60)).padStart(2, "0");

  return `${hours}:${String(minute % 60).padStart(2, "0")}`;
}

export function formatClockMinute(minute: number, format: TimeFormat): string {
  if (format === "24h") {
    return formatMinute(minute);
  }

  const hours = Math.floor(minute / 60) % 24;

  return `${hours % 12 || 12}:${String(minute % 60).padStart(2, "0")} ${hours < 12 ? "AM" : "PM"}`;
}

export function formatClockTime(date: Date, format: TimeFormat): string {
  return formatClockMinute(date.getHours() * 60 + date.getMinutes(), format);
}
