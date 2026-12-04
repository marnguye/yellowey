export function getToday(): Date {
  const now = new Date();

  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
}

export function addDays(date: Date, amount: number): Date {
  const result = new Date(date);

  result.setDate(result.getDate() + amount);

  return result;
}

export function startOfMonth(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

export function endOfMonth(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth() + 1, 0);
}

export function isSameDay(first: Date, second: Date): boolean {
  return (
    first.getFullYear() === second.getFullYear() &&
    first.getMonth() === second.getMonth() &&
    first.getDate() === second.getDate()
  );
}

export function isSameMonth(first: Date, second: Date): boolean {
  return first.getFullYear() === second.getFullYear() && first.getMonth() === second.getMonth();
}

export function addMonths(date: Date, amount: number): Date {
  const target = new Date(date.getFullYear(), date.getMonth() + amount, 1);

  const lastDay = endOfMonth(target).getDate();

  target.setDate(Math.min(date.getDate(), lastDay));

  return target;
}

export function startOfWeek(date: Date): Date {
  const offset = (date.getDay() + 6) % 7;

  return addDays(date, -offset);
}

export function getMonthDays(date: Date): Date[] {
  const firstDay = startOfWeek(startOfMonth(date));

  return Array.from({ length: 42 }, (_, index) => addDays(firstDay, index));
}

export function getMonthGridDays(date: Date): Date[] {
  const firstDay = startOfMonth(date);
  const lastDay = endOfMonth(date);

  const gridStart = startOfWeek(firstDay);
  const gridEnd = addDays(startOfWeek(lastDay), 6);

  const days: Date[] = [];

  for (let current = gridStart; current <= gridEnd; current = addDays(current, 1)) {
    days.push(current);
  }

  return days;
}

export function getDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

export function isWeekend(date: Date): boolean {
  return date.getDay() === 0 || date.getDay() === 6;
}
