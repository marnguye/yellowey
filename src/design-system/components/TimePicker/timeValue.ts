export function parseTime(input: string): string | null {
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

export function isCompleteTime(input: string): boolean {
  return /^(\d{2}:\d{2}|\d{4})$/.test(input.trim());
}
