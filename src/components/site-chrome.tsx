"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { FoundationFooter } from "@/design/FoundationFooter";
import { FoundationHeader, type FoundationHeaderItem } from "@/design/FoundationHeader";
import type { FoundationLinkProps } from "@/design/FoundationLink";
import navigation from "@/design/navigation.json";

// Host router link, so internal hrefs navigate client-side.
function RouterLink(props: FoundationLinkProps) {
  return <Link {...props} />;
}

// Routes are repeated from src/lib/venues.ts, which reads edition files and cannot load in a client component.
const KALSHI = "/world-cup-2026";
const POLYMARKET = "/world-cup-2026/polymarket";
const INERT_TARGETS = ["#main", "#site-footer"];

// The Polymarket item appears once that venue has an edition. Methods follows the report being read.
export function SiteHeader({ polymarket }: { polymarket: boolean }) {
  const pathname = usePathname();
  // Prefix matching would also light a report's item on its methods page and on the other venue's pages, so match exactly.
  const report = (id: string, label: string, href: string): FoundationHeaderItem => ({
    type: "link", id, label, href, activePaths: pathname === href ? [href] : [], placement: "left",
  });
  const methods = `${pathname.startsWith(POLYMARKET) ? POLYMARKET : KALSHI}/methods`;
  const items: FoundationHeaderItem[] = [
    report("world-cup-2026", "2026 World Cup", KALSHI),
    ...(polymarket ? [report("world-cup-2026-polymarket", "Polymarket", POLYMARKET)] : []),
    { type: "link", id: "methods", label: "Methods", href: methods, placement: "right" },
  ];
  return (
    <FoundationHeader
      items={items}
      currentPath={pathname}
      homeHref={navigation.foundationOrigin}
      siteName="OddsFox"
      siteHref="/"
      LinkComponent={RouterLink}
      inertTargets={INERT_TARGETS}
    />
  );
}

export function SiteFooter() {
  return <FoundationFooter id="site-footer" LinkComponent={RouterLink} />;
}
