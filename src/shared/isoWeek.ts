export interface IsoWeek {
  week: number;
  weekYear: number;
}

export function getIsoWeek(date: Date): IsoWeek {
  const weekday = date.getDay() || 7;
  const thursday = new Date(
    Date.UTC(date.getFullYear(), date.getMonth(), date.getDate() + 4 - weekday),
  );
  const weekYear = thursday.getUTCFullYear();
  const firstThursday = new Date(Date.UTC(weekYear, 0, 4));
  firstThursday.setUTCDate(firstThursday.getUTCDate() + 4 - (firstThursday.getUTCDay() || 7));

  return {
    week: Math.round((thursday.getTime() - firstThursday.getTime()) / 604_800_000) + 1,
    weekYear,
  };
}
