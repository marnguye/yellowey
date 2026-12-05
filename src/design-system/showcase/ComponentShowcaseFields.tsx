import { useState } from "react";

import { Checkbox, DatePicker, Input, Select, Switch, TimePicker } from "../components";

const DENSITIES = [
  { value: "compact", label: "Compact", shortcut: "c" },
  { value: "comfortable", label: "Comfortable" },
] as const;

export function ComponentShowcaseFields() {
  const [date, setDate] = useState("2026-12-04");
  const [density, setDensity] = useState<(typeof DENSITIES)[number]["value"]>("comfortable");
  const [time, setTime] = useState("09:07");

  return (
    <section className="grid min-w-0 content-start gap-3" aria-labelledby="fields-heading">
      <h2
        id="fields-heading"
        className="m-0 text-xs font-medium uppercase tracking-label text-secondary"
      >
        Fields
      </h2>
      <label className="grid gap-1 text-xs text-secondary">
        <span>Search</span>
        <Input type="search" placeholder="Find something" />
      </label>
      <label className="grid gap-1 text-xs text-secondary">
        <span>Disabled field</span>
        <Input aria-label="Disabled field" disabled placeholder="Not editable" />
      </label>
      <div className="grid gap-1 text-xs text-secondary">
        <label htmlFor="invalid-showcase-field">Invalid field</label>
        <Input
          id="invalid-showcase-field"
          aria-invalid="true"
          aria-describedby="invalid-showcase-field-error"
          value="Review this value"
          readOnly
        />
        <span id="invalid-showcase-field-error" className="text-danger" role="alert">
          Choose a valid value.
        </span>
      </div>
      <label className="grid gap-1 text-xs text-secondary">
        <span>Event date</span>
        <DatePicker value={date} label="Event date" onChange={setDate} />
      </label>
      <label className="grid gap-1 text-xs text-secondary">
        <span>Notes</span>
        <textarea
          className="ds-field min-h-20 resize-y px-3 py-2 text-sm placeholder:text-tertiary"
          data-field-variant="inline"
          placeholder="Add notes"
        />
      </label>
      <div className="grid gap-1 text-xs text-secondary">
        <span>Display density</span>
        <Select label="Display density" value={density} options={DENSITIES} onChange={setDensity} />
        <Select
          label="Compact disabled select"
          size="compact"
          value=""
          placeholder="Disabled"
          options={DENSITIES}
          onChange={() => undefined}
          disabled
        />
        <Select
          label="Invalid select"
          value=""
          placeholder="Invalid"
          options={DENSITIES}
          onChange={() => undefined}
          invalid
        />
      </div>
      <div className="grid gap-1 text-xs text-secondary">
        <span>Time, regular, invalid and disabled</span>
        <TimePicker label="Event time" value={time} onChange={setTime} />
        <TimePicker label="Invalid time" value={time} onChange={setTime} invalid />
        <TimePicker label="Disabled time" value={time} onChange={setTime} disabled />
        <DatePicker variant="heading" value={date} label="Heading date" onChange={setDate} />
        <DatePicker value={date} label="Disabled date" onChange={setDate} disabled />
        <DatePicker value={date} label="Invalid date" onChange={setDate} invalid />
      </div>
      <div className="flex min-h-control-touch items-center justify-between gap-2 max-[42rem]:items-start max-[42rem]:flex-col">
        <span className="flex min-h-control-touch items-center gap-2 text-sm text-primary">
          <Checkbox aria-label="Show weekends" defaultChecked />
          Show weekends
        </span>
        <span className="flex min-h-control-touch items-center gap-2 text-sm text-primary">
          <Switch aria-label="Use 24-hour time" />
          24-hour time
        </span>
      </div>
    </section>
  );
}
