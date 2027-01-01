"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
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
  // A plain "#section" link leaves a history entry without the router's state, and the router ignores Back to
  // such an entry: the address changes but the page does not. So give the new entry the state the router wrote
  // for the page on show; the link keeps the browser's own scrolling and focus. The state is read here, after
  // the router has written it, because a later read could describe a page that is still loading. An entry made
  // before this ran has no state either; Back to one on another page has to load that page.
  useEffect(() => {
    const shown: unknown = window.history.state;
    const record = (event: PopStateEvent) => {
      if (event.state !== null) return;
      if (window.location.pathname !== pathname) window.location.reload();
      else window.history.replaceState(shown, "", window.location.href);
    };
    window.addEventListener("popstate", record);
    return () => window.removeEventListener("popstate", record);
  }, [pathname]);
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
