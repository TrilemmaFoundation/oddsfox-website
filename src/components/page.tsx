import type { ReactNode } from "react";

// The content grid for a light page. It uses the header's own container class and the header's 80rem inner width, so the
// page's left edge is the header's logo and footer's left edge at every breakpoint. Text and charts are capped at the reading
// width and left-aligned inside it.
export function Page({ children }: { children: ReactNode }) {
  return (
    <div className="foundation-container">
      <div className="mx-auto max-w-7xl py-16">
        <div className="max-w-reading space-y-16">{children}</div>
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
