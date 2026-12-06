import { useState } from "react";

import { DatePicker, TimePicker } from "../components";
import { ComponentShowcaseSection } from "./ComponentShowcaseSection";

export function ComponentShowcasePickers() {
  const [date, setDate] = useState("2026-12-04");
  const [time, setTime] = useState("09:07");

  return (
    <ComponentShowcaseSection title="Date and time">
      <div className="grid gap-2">
        <p className="m-0 text-xs text-secondary">Default</p>

        <div className="flex flex-wrap items-center gap-2">
          <DatePicker label="Event date" value={date} onChange={setDate} />

          <TimePicker label="Event time" value={time} onChange={setTime} />
        </div>
      </div>

      <div className="grid gap-2">
        <p className="m-0 text-xs text-secondary">Invalid</p>

        <div className="flex flex-wrap items-center gap-2">
          <DatePicker label="Invalid date" value={date} onChange={setDate} invalid />

          <TimePicker label="Invalid time" value={time} onChange={setTime} invalid />
        </div>
      </div>

      <div className="grid gap-2">
        <p className="m-0 text-xs text-secondary">Disabled</p>

        <div className="flex flex-wrap items-center gap-2">
          <DatePicker label="Disabled date" value={date} onChange={setDate} disabled />

          <TimePicker label="Disabled time" value={time} onChange={setTime} disabled />
        </div>
      </div>

      <div className="grid gap-2">
        <p className="m-0 text-xs text-secondary">Heading</p>

        <DatePicker variant="heading" label="Heading date" value={date} onChange={setDate} />
      </div>
    </ComponentShowcaseSection>
  );
}
