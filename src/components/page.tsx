import Link from "next/link";
import type { ReactNode } from "react";
import { editionDownload, type Edition, type Venue } from "@/lib/editions";
import { formatDate } from "@/lib/format";
import { VENUES } from "@/lib/venues";
import styles from "./page.module.css";

type EditionLinksProps = { edition: Edition | null; venue: Venue; methods?: boolean };

export function EditionLinks({ edition, venue, methods = false }: EditionLinksProps) {
  return (
    <div className={styles.actions}>
      <Link href={methods ? VENUES[venue].report : VENUES[venue].methods}>{methods ? "Back to report" : "Methods"}</Link>
      {edition && (
        <a {...editionDownload(edition, "json")}>
          <svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
            <path d="M10 2v10m-4-4 4 4 4-4M3 12v5h14v-5" />
          </svg>
          Download the data
        </a>
      )}
    </div>
  );
}

// The page's title. Each venue's byline and links sit in its own section, since the editions have different dates.
export function Page({ title, intro, children }: { title: ReactNode; intro?: ReactNode; children: ReactNode }) {
  return (
    <article className={`foundation-container ${styles.page}`}>
      <div className="mx-auto max-w-7xl">
        <header className={styles.pageHeader}>
          <h1 className="title">{title}</h1>
          {intro && <p className="mt-4 max-w-reading text-pretty">{intro}</p>}
        </header>
        {children}
      </div>
    </article>
  );
}

// A venue's section heading, with its edition dates and links.
export function VenueHeader({ edition, venue, methods = false }: { edition: Edition | null; venue: Venue; methods?: boolean }) {
  return (
    <header className={styles.header}>
      <h2 id={venue}>{VENUES[venue].name}</h2>
      <div className={styles.byline}>
        {edition && (
          <p className="text-slate">
            <span><time dateTime={edition.generated_at}>{formatDate(edition.generated_at)}</time> edition</span>
            <span>Trades from {formatDate(edition.data.first_trade_at)} to {formatDate(edition.data.last_trade_at)} (UTC)</span>
          </p>
        )}
        <EditionLinks edition={edition} venue={venue} methods={methods} />
      </div>
    </header>
  );
}

type FindingProps = {
  id: string;
  title: string;
  children: ReactNode;
  chart?: ReactNode;
  actions?: ReactNode;
};

// A finding sits under its venue's heading, so it is an h3.
export function Finding({ id, title, children, chart, actions }: FindingProps) {
  return (
    <section className={styles.finding} aria-labelledby={id}>
      <div className="space-y-4">
        <h3 id={id}>{title}</h3>
        {children}
      </div>
      {chart}
      {actions && <div className={styles.actions}>{actions}</div>}
    </section>
  );
}
