import type { ReactNode } from "react";

import { ComponentShowcaseButtons } from "./ComponentShowcaseButtons";
import { ComponentShowcaseColors } from "./ComponentShowcaseColors";
import { ComponentShowcaseFields } from "./ComponentShowcaseFields";
import { ComponentShowcaseOverlays } from "./ComponentShowcaseOverlays";

export function ComponentShowcase({ appearance }: { appearance: ReactNode }) {
  return (
    <div className="mx-auto grid w-full max-w-5xl content-start gap-8 px-4 py-6 sm:px-6">
      <header className="flex min-w-0 flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
        <h1 className="m-0 text-xl font-semibold tracking-tight text-primary">Design system</h1>

        {appearance}
      </header>

      <ComponentShowcaseButtons />

      <div className="grid grid-cols-1 items-start gap-8 md:grid-cols-2">
        <ComponentShowcaseFields />
        <ComponentShowcaseOverlays />
      </div>

      <div className="border-t border-border pt-6">
        <ComponentShowcaseColors />
      </div>
    </div>
  );
}
