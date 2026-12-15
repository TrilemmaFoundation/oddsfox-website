"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { FoundationHeader, type FoundationHeaderItem } from "@/design/FoundationHeader";
import type { FoundationLinkProps } from "@/design/FoundationLink";
import navigation from "@/design/navigation.json";
import { ROUTES } from "@/lib/routes";

// Host router link, so internal hrefs navigate client-side.
function RouterLink(props: FoundationLinkProps) {
  return <Link {...props} />;
}

const INERT_TARGETS = ["#main", "#site-footer"];

export function SiteHeader() {
  const pathname = usePathname();
  // Prefix matching would also light the report on its methods page, so match exactly.
  const report = (id: string, label: string, href: string): FoundationHeaderItem => ({
    type: "link", id, label, href, activePaths: pathname === href ? [href] : [], placement: "left",
  });
  const items: FoundationHeaderItem[] = [
    report("world-cup-2026", "2026 World Cup", ROUTES.report),
    { type: "link", id: "methods", label: "Methods", href: ROUTES.methods, placement: "right" },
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
