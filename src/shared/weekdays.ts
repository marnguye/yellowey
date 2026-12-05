const short = new Intl.DateTimeFormat("en", { weekday: "short" });
const long = new Intl.DateTimeFormat("en", { weekday: "long" });

export const WEEKDAYS = Array.from({ length: 7 }, (_, index) => {
  const date = new Date(2024, 0, 1 + index);

  return { short: short.format(date), long: long.format(date) };
});
