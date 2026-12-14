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
const REPORT = "/world-cup-2026";
const METHODS = "/world-cup-2026/methods";
const INERT_TARGETS = ["#main", "#site-footer"];

export function SiteHeader() {
  const pathname = usePathname();
  // Prefix matching would also light the report on its methods page, so match exactly.
  const report = (id: string, label: string, href: string): FoundationHeaderItem => ({
    type: "link", id, label, href, activePaths: pathname === href ? [href] : [], placement: "left",
  });
  const items: FoundationHeaderItem[] = [
    report("world-cup-2026", "2026 World Cup", REPORT),
    { type: "link", id: "methods", label: "Methods", href: METHODS, placement: "right" },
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
