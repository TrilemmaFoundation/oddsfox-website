import type { Metadata } from "next";
import Link from "next/link";
import { VENUES } from "@/lib/venues";
import styles from "@/components/page.module.css";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <div className={`foundation-container ${styles.page}`}>
      <div className="mx-auto max-w-7xl">
        <p className="label mb-4 text-slate">Error 404</p>
        <h1 className="title">Page not found</h1>
        <p className="mt-5 max-w-reading">Check the address or use one of these links to continue reading.</p>
        <nav className={`${styles.actions} mt-6`} aria-label="Continue reading">
          <Link href={VENUES.kalshi.report}>2026 World Cup report</Link>
          <Link href={VENUES.kalshi.methods}>Methods</Link>
          <Link href="/">OddsFox home</Link>
        </nav>
      </div>
    </div>
  );
}
