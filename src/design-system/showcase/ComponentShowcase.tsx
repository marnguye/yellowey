import { useState } from "react";
import { CalendarDays, Check, CircleHelp, MoreHorizontal } from "lucide-react";
import {
  Button,
  Checkbox,
  DatePicker,
  Dialog,
  DropdownMenu,
  IconButton,
  Input,
  Select,
  Separator,
  Switch,
  Tooltip,
} from "../components";
import { AppearanceSelect } from "./AppearanceSelect";

export function ComponentShowcase() {
  const [date, setDate] = useState("2026-12-04");

  return (
    <div className="grid w-full max-w-5xl content-start gap-6 py-3">
      <header className="flex items-center justify-between gap-4 border-b border-border pb-4 max-[42rem]:items-start">
        <div>
          <p className="mb-1 mt-0 text-xs text-secondary">Yellowey · Development preview</p>
          <h1 className="m-0 text-xl font-semibold leading-tight max-[42rem]:text-lg">
            Design system
          </h1>
        </div>
        <AppearanceSelect />
      </header>

      <div className="grid grid-cols-1 items-start gap-6 md:grid-cols-2">
        <section className="grid min-w-0 content-start gap-3" aria-labelledby="buttons-heading">
          <h2
            id="buttons-heading"
            className="m-0 text-xs font-medium uppercase tracking-label text-secondary"
          >
            Buttons
          </h2>
          <div className="flex min-h-control-touch flex-wrap items-center gap-2">
            <Button variant="accent">
              <Check />
              Accent
            </Button>
            <Button>Neutral</Button>
            <Button variant="quiet">Quiet</Button>
            <Button variant="danger">Remove</Button>
            <Button disabled>Disabled</Button>
          </div>
          <Separator />
          <div className="flex min-h-control-touch flex-wrap items-center gap-2">
            <Button size="compact">Compact</Button>
            <Button size="regular">Regular</Button>
            <Button size="touch">Touch</Button>
            <IconButton aria-label="Open calendar" icon={CalendarDays} />
            <IconButton aria-label="More actions" icon={MoreHorizontal} size="compact" />
          </div>
        </section>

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
          <label className="grid gap-1 text-xs text-secondary">
            <span>Display density</span>
            <Select defaultValue="comfortable">
              <option value="compact">Compact</option>
              <option value="comfortable">Comfortable</option>
            </Select>
          </label>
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

        <section className="grid min-w-0 content-start gap-3" aria-labelledby="menus-heading">
          <h2
            id="menus-heading"
            className="m-0 text-xs font-medium uppercase tracking-label text-secondary"
          >
            Menus and help
          </h2>
          <div className="flex min-h-control-touch flex-wrap items-center gap-2">
            <DropdownMenu
              label="Actions"
              items={[
                { label: "Open" },
                { label: "Duplicate", separatorBefore: true },
                { label: "Delete", disabled: true },
              ]}
            />
            <Tooltip content="Keyboard shortcuts are available">
              <CircleHelp aria-hidden="true" />
            </Tooltip>
          </div>
        </section>

        <section className="grid min-w-0 content-start gap-3" aria-labelledby="dialog-heading">
          <h2
            id="dialog-heading"
            className="m-0 text-xs font-medium uppercase tracking-label text-secondary"
          >
            Dialog
          </h2>
          <Dialog
            trigger="Open dialog"
            title="A small dialog"
            description="Focused content with keyboard dismissal and focus return."
          >
            <p className="mb-4 mt-0 text-sm text-secondary">
              Dialogs stay compact and use the same surface tokens.
            </p>
          </Dialog>
        </section>
      </div>

      <section className="grid min-w-0 content-start gap-3" aria-labelledby="tokens-heading">
        <h2
          id="tokens-heading"
          className="m-0 text-xs font-medium uppercase tracking-label text-secondary"
        >
          Status and calendar colors
        </h2>
        <div className="flex flex-wrap gap-2">
          <span className="inline-flex min-h-control-compact items-center rounded-control bg-success-subtle px-2 text-xs font-medium text-success">
            Success
          </span>
          <span className="inline-flex min-h-control-compact items-center rounded-control bg-warning-subtle px-2 text-xs font-medium text-warning">
            Warning
          </span>
          <span className="inline-flex min-h-control-compact items-center rounded-control bg-danger-subtle px-2 text-xs font-medium text-danger">
            Error
          </span>
          <span className="inline-flex min-h-control-compact items-center rounded-control bg-info-subtle px-2 text-xs font-medium text-info">
            Info
          </span>
          <span className="inline-flex min-h-control-compact items-center rounded-control bg-event-yellow px-2 text-xs font-medium text-event-yellow-text">
            Focus
          </span>
          <span className="inline-flex min-h-control-compact items-center rounded-control bg-event-green px-2 text-xs font-medium text-event-green-text">
            Personal
          </span>
          <span className="inline-flex min-h-control-compact items-center rounded-control bg-event-blue px-2 text-xs font-medium text-event-blue-text">
            Work
          </span>
          <span className="inline-flex min-h-control-compact items-center rounded-control bg-event-purple px-2 text-xs font-medium text-event-purple-text">
            Shared
          </span>
          <span className="inline-flex min-h-control-compact items-center rounded-control bg-event-red px-2 text-xs font-medium text-event-red-text">
            Important
          </span>
          <span className="inline-flex min-h-control-compact items-center rounded-control bg-event-gray px-2 text-xs font-medium text-event-gray-text">
            Other
          </span>
        </div>
      </section>
    </div>
  );
}
