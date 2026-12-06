import { ComponentShowcaseInputs } from "./ComponentShowcaseInputs";
import { ComponentShowcasePickers } from "./ComponentShowcasePickers";
import { ComponentShowcaseSelection } from "./ComponentShowcaseSelection";

export function ComponentShowcaseFields() {
  return (
    <div className="grid min-w-0 content-start gap-8">
      <ComponentShowcaseInputs />
      <ComponentShowcasePickers />
      <ComponentShowcaseSelection />
    </div>
  );
}
