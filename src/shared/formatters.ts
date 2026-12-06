export const timeFormatter = new Intl.DateTimeFormat("en-GB", {
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

export const shortDateFormatter = new Intl.DateTimeFormat("en", { month: "short", day: "numeric" });

export const fullDateFormatter = new Intl.DateTimeFormat("en", { dateStyle: "full" });

export function formatMinute(minute: number): string {
  const hours = String(Math.floor(minute / 60)).padStart(2, "0");

  return `${hours}:${String(minute % 60).padStart(2, "0")}`;
}
