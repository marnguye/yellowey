import { useId } from "react";
import type { ReactNode } from "react";

interface ComponentShowcaseSectionProps {
  title: string;
  children: ReactNode;
}

export function ComponentShowcaseSection({ title, children }: ComponentShowcaseSectionProps) {
  const id = useId();

  return (
    <section className="grid min-w-0 content-start gap-4" aria-labelledby={id}>
      <h2 id={id} className="m-0 text-sm font-semibold text-primary">
        {title}
      </h2>

      {children}
    </section>
  );
}
