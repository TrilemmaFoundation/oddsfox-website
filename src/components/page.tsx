import type { ReactNode } from "react";
import { ChartFigure, type ChartTable } from "@/components/charts";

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

// The dark band at the top of every page: a gold eyebrow, the page title and optional content such as stat tiles. Same
// container and padding as the landing hero, so the band and the body below share one left edge.
export function PageHeader({ eyebrow, title, children }: { eyebrow: string; title: string; children?: ReactNode }) {
  return (
    <header className="bg-ink text-paper">
      <div className="mx-auto max-w-content space-y-8 px-6 py-16 sm:px-12 sm:py-24">
        <div className="space-y-4">
          <p className="label text-gold">{eyebrow}</p>
          <h1 className="title max-w-reading">{title}</h1>
        </div>
        {children}
      </div>
    </header>
  );
}

// One finding: a blue topic, a title that states the result, then the chart with its caption and data table. A finding with
// no chart (nothing to chart) shows its title and an optional caption only.
export function Finding({
  id,
  topic,
  title,
  caption,
  table,
  children,
}: {
  id: string;
  topic: string;
  title: string;
  caption: string;
  table?: ChartTable;
  children?: ReactNode;
}) {
  return (
    <section aria-labelledby={id} className="max-w-reading space-y-4">
      <p className="label text-blue">{topic}</p>
      <h2 id={id} className="figure-text">
        {title}
      </h2>
      {table && children ? (
        <ChartFigure caption={caption} table={table}>
          {children}
        </ChartFigure>
      ) : caption ? (
        <p className="text-slate">{caption}</p>
      ) : null}
    </section>
  );
}
