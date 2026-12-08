export type TimePickerFormat = "24h" | "12h";

const MERIDIEM_TIME = /^(\d{1,2})(?::?(\d{2}))?\s*([ap])\.?m?\.?$/i;

function pad(value: number): string {
  return String(value).padStart(2, "0");
}

export function to12Hour(value: string): { hour: number; minute: string; period: "AM" | "PM" } {
  const [hour = "0", minute = "00"] = value.split(":");
  const hours = Number(hour);

  return { hour: hours % 12 || 12, minute, period: hours < 12 ? "AM" : "PM" };
}

export function from12Hour(hour: number, minute: string, period: "AM" | "PM"): string {
  return `${pad((hour % 12) + (period === "PM" ? 12 : 0))}:${minute}`;
}

export function formatTimeValue(value: string, format: TimePickerFormat): string {
  if (format === "24h") {
    return value;
  }

  const { hour, minute, period } = to12Hour(value);

  return `${hour}:${minute} ${period}`;
}

export function parseTime(input: string, format: TimePickerFormat = "24h"): string | null {
  const meridiem = format === "12h" ? input.trim().match(MERIDIEM_TIME) : null;

  if (meridiem) {
    const hour = Number(meridiem[1]);
    const minute = Number(meridiem[2] ?? 0);

    return hour < 1 || hour > 12 || minute > 59
      ? null
      : from12Hour(hour, pad(minute), meridiem[3].toLowerCase() === "a" ? "AM" : "PM");
  }

  const match = input.trim().match(/^(\d{1,2})(?::?(\d{2}))?$/);

  if (!match) {
    return null;
  }

  const hour = Number(match[1]);
  const minute = Number(match[2] ?? 0);

  if (hour > 23 || minute > 59) {
    return null;
  }

  return `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
}

export function isCompleteTime(input: string, format: TimePickerFormat = "24h"): boolean {
  const text = input.trim();

  return /^(\d{2}:\d{2}|\d{4})$/.test(text) || (format === "12h" && MERIDIEM_TIME.test(text));
}

const TIME_OPTIONS = Array.from({ length: 96 }, (_, index) => {
  const hour = Math.floor(index / 4);
  const minute = (index % 4) * 15;

  return `${pad(hour)}:${pad(minute)}`;
});

export function getTimeOptions(value: string): readonly string[] {
  return TIME_OPTIONS.includes(value) ? TIME_OPTIONS : [...TIME_OPTIONS, value].sort();
}
