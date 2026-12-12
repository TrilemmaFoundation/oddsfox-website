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

const METHODS = "/world-cup-2026/methods";
const INERT_TARGETS = ["#main", "#site-note", "#site-footer"];

export function SiteHeader() {
  const pathname = usePathname();
  const items: FoundationHeaderItem[] = [
    {
      type: "link",
      id: "world-cup-2026",
      label: "2026 World Cup",
      href: "/world-cup-2026",
      // Prefix matching would also light this item on the methods page, so it is off there.
      activePaths: pathname === METHODS ? [] : ["/world-cup-2026"],
      placement: "right",
    },
    { type: "link", id: "methods", label: "Methods", href: METHODS, placement: "right" },
    { type: "link", id: "privacy", label: "Privacy", href: "/privacy", placement: "right" },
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
