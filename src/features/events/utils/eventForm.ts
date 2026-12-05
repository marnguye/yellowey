import type { CalendarEvent, CreateEventInput } from "../event.types";

import type { EventDraft } from "../eventInspector.types";

import {
  addCalendarDays,
  calendarDateToLocalDate,
  formatDateInput,
  isCalendarDate,
  localDateTimeToIso,
} from "./eventDate";

import { validateEvent } from "./eventValidation";

export interface EventFormValues {
  title: string;
  allDay: boolean;
  date: string;
  startTime: string;
  endDate: string;
  endTime: string;
  location: string;
  description: string;
}

export function createEventDraft(date: Date, startMinute = 540): EventDraft {
  const day = new Date(date);
  day.setHours(0, 0, 0, 0);

  const normalizedStart = Number.isFinite(startMinute)
    ? Math.max(0, Math.min(1439, Math.floor(startMinute)))
    : 540;
  const endMinute = normalizedStart + 60;
  const dateKey = formatDateInput(day);

  return {
    date: day,
    endDate: calendarDateToLocalDate(addCalendarDays(dateKey, Math.floor(endMinute / 1440))),
    startTime: formatMinuteOfDay(normalizedStart),
    endTime: formatMinuteOfDay(endMinute % 1440),
  };
}

function formatMinuteOfDay(minutes: number): string {
  return `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
}

export { formatDateInput } from "./eventDate";

export function formatTimeInput(date: Date): string {
  const hours = String(date.getHours()).padStart(2, "0");
  const minutes = String(date.getMinutes()).padStart(2, "0");

  return `${hours}:${minutes}`;
}

export function draftToForm(draft: EventDraft): EventFormValues {
  const date = formatDateInput(draft.date);

  return {
    title: "",
    allDay: false,
    date,
    startTime: draft.startTime,
    endDate: formatDateInput(draft.endDate),
    endTime: draft.endTime,
    location: "",
    description: "",
  };
}

export function eventToForm(event: CalendarEvent): EventFormValues {
  const content = {
    title: event.title,
    location: event.location ?? "",
    description: event.description ?? "",
  };

  if (event.allDay) {
    return {
      ...content,
      allDay: true,
      date: event.startsAt,
      startTime: "09:00",
      endDate: addCalendarDays(event.endsAt, -1),
      endTime: "10:00",
    };
  }

  const start = new Date(event.startsAt);
  const end = new Date(event.endsAt);

  return {
    ...content,
    allDay: false,
    date: formatDateInput(start),
    startTime: formatTimeInput(start),
    endDate: formatDateInput(end),
    endTime: formatTimeInput(end),
  };
}

export function isEventFormDirty(current: EventFormValues, initial: EventFormValues): boolean {
  return (
    current.title !== initial.title ||
    current.allDay !== initial.allDay ||
    current.date !== initial.date ||
    current.startTime !== initial.startTime ||
    current.endDate !== initial.endDate ||
    current.endTime !== initial.endTime ||
    current.location !== initial.location ||
    current.description !== initial.description
  );
}

export function moveFormStart(
  values: EventFormValues,
  date: string,
  startTime: string,
): EventFormValues {
  if (!isCalendarDate(date)) {
    return { ...values, date };
  }

  if (values.allDay && isCalendarDate(values.date) && isCalendarDate(values.endDate)) {
    const span =
      (Date.parse(`${values.endDate}T00:00:00Z`) - Date.parse(`${values.date}T00:00:00Z`)) /
      (24 * 60 * 60 * 1000);

    return {
      ...values,
      date,
      endDate: addCalendarDays(date, Math.max(0, span)),
    };
  }

  try {
    const oldStart = Date.parse(localDateTimeToIso(values.date, values.startTime));
    const oldEnd = Date.parse(localDateTimeToIso(values.endDate, values.endTime));
    const newStart = Date.parse(localDateTimeToIso(date, startTime));
    const duration = oldEnd - oldStart;

    if (duration > 0) {
      const newEnd = new Date(newStart + duration);

      return {
        ...values,
        date,
        startTime,
        endDate: formatDateInput(newEnd),
        endTime: formatTimeInput(newEnd),
      };
    }
  } catch {
    return { ...values, date, startTime, endDate: values.endDate < date ? date : values.endDate };
  }

  return { ...values, date, startTime, endDate: values.endDate < date ? date : values.endDate };
}

export function formToEvent(form: EventFormValues): CreateEventInput {
  const content = {
    title: form.title,
    location: form.location,
    description: form.description,
  };

  if (!isCalendarDate(form.date) || !isCalendarDate(form.endDate)) {
    throw new Error("Enter a valid date.");
  }

  if (form.endDate < form.date) {
    throw new Error("End date cannot be before start date.");
  }

  if (form.allDay) {
    return validateEvent({
      ...content,
      allDay: true,
      startsAt: form.date,
      endsAt: addCalendarDays(form.endDate, 1),
    });
  }

  return validateEvent({
    ...content,
    startsAt: localDateTimeToIso(form.date, form.startTime),
    endsAt: localDateTimeToIso(form.endDate, form.endTime),
  });
}
