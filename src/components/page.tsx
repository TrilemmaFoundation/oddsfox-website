import type { ReactNode } from "react";

// The content grid for a light page. It uses the header's own container class and the header's 80rem inner width, so the
// page's left and right edges are the header's content edges at every breakpoint. Titles, stats and charts take that full width.
// Prose is capped where it is written: a block of text carries max-w-reading.
export function Page({ children }: { children: ReactNode }) {
  return (
    <div className="foundation-container">
      <div className="mx-auto max-w-7xl py-16">
        <div className="space-y-16">{children}</div>
      </div>
    </div>
  );
}

// One finding: a title that states the result, then its chart. A finding with nothing to chart is the title alone.
export function Finding({ id, title, children }: { id: string; title: string; children?: ReactNode }) {
  return (
    <section aria-labelledby={id} className="space-y-4">
      <h2 id={id} className="figure-text">
        {title}
      </h2>
      {children ? <figure>{children}</figure> : null}
    </section>
  );
}
