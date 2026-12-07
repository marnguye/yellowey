import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";

import type { CalendarEvent } from "../../../events/event.types";
import { Timeline } from "./Timeline";

it("shows ongoing all-day and timed events, sorts all-day first, and selects the current occurrence", () => {
  const selectedDate = new Date(2026, 11, 5, 12);
  const events: CalendarEvent[] = [
    {
      id: "overnight",
      title: "Overnight work",
      startsAt: new Date(2026, 11, 4, 23).toISOString(),
      endsAt: new Date(2026, 11, 5, 2).toISOString(),
    },
    {
      id: "conference",
      title: "Conference",
      allDay: true,
      startsAt: "2026-12-04",
      endsAt: "2026-12-07",
    },
  ];
  const onSelectEvent = vi.fn();

  render(
    <Timeline
      selectedDate={selectedDate}
      events={events}
      selectedEventId="conference"
      onSelectEvent={onSelectEvent}
    />,
  );

  const buttons = screen.getAllByRole("button");
  expect(buttons[0].textContent).toContain("Conference");
  expect(buttons[1].textContent).toContain("Overnight work");
  expect(buttons[0].textContent).toContain("All day · 04.12.2026 – 06.12.2026");
  expect(buttons[1].textContent).toContain("04.12.2026 23:00 – 05.12.2026 02:00");
  expect(buttons.map((button) => button.getAttribute("aria-pressed"))).toEqual(["true", "false"]);

  fireEvent.click(buttons[0]);
  expect(onSelectEvent).toHaveBeenCalledWith(events[1], selectedDate);
});
