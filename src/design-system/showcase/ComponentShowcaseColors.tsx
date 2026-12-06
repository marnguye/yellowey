import { ComponentShowcaseSection } from "./ComponentShowcaseSection";

const SEMANTIC_COLORS = [
  {
    label: "Success",
    className: "bg-success-subtle text-success",
  },
  {
    label: "Warning",
    className: "bg-warning-subtle text-warning",
  },
  {
    label: "Error",
    className: "bg-danger-subtle text-danger",
  },
  {
    label: "Info",
    className: "bg-info-subtle text-info",
  },
] as const;

const CALENDAR_COLORS = [
  {
    label: "Yellow",
    className: "bg-event-yellow text-event-yellow-text",
  },
  {
    label: "Green",
    className: "bg-event-green text-event-green-text",
  },
  {
    label: "Blue",
    className: "bg-event-blue text-event-blue-text",
  },
  {
    label: "Purple",
    className: "bg-event-purple text-event-purple-text",
  },
  {
    label: "Red",
    className: "bg-event-red text-event-red-text",
  },
  {
    label: "Gray",
    className: "bg-event-gray text-event-gray-text",
  },
] as const;

interface ColorSample {
  label: string;
  className: string;
}

function ColorSamples({ colors }: { colors: readonly ColorSample[] }) {
  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
      {colors.map(({ label, className }) => (
        <div
          key={label}
          className={`flex min-h-control-touch items-center rounded-control px-3 text-xs font-medium ${className}`}
        >
          {label}
        </div>
      ))}
    </div>
  );
}

export function ComponentShowcaseColors() {
  return (
    <div className="grid gap-6">
      <ComponentShowcaseSection title="Semantic colors">
        <ColorSamples colors={SEMANTIC_COLORS} />
      </ComponentShowcaseSection>

      <ComponentShowcaseSection title="Calendar colors">
        <ColorSamples colors={CALENDAR_COLORS} />
      </ComponentShowcaseSection>
    </div>
  );
}
