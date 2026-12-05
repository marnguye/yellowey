export type CustomDayCount = 2 | 3 | 4 | 5 | 6;

export type CalendarView = "day" | CustomDayCount | "week" | "month";

export type TimeGridView = Exclude<CalendarView, "month">;
