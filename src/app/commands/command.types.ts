export type CommandId =
  | "calendar.today"
  | "calendar.nextDay"
  | "calendar.previousDay"
  | "calendar.nextWeek"
  | "calendar.previousWeek"
  | "calendar.nextMonth"
  | "calendar.previousMonth"
  | "calendar.startOfMonth"
  | "calendar.endOfMonth"
  | "calendar.nextPeriod"
  | "calendar.previousPeriod"
  | "calendar.view.day"
  | "calendar.view.week"
  | "calendar.view.month"
  | "event.create";

export interface Command {
  label: string;
  execute: () => void;
  enabled?: boolean;
}

export type CommandRegistry = Partial<Record<CommandId, Command>>;
