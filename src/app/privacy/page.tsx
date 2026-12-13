import type { Metadata } from "next";
import { PageHeader } from "@/components/page";

export const metadata: Metadata = { title: "Privacy" };

export default function Privacy() {
  return (
    <article>
      <PageHeader eyebrow="OddsFox" title="Privacy" />
      <div className="mx-auto max-w-content px-6 py-16 sm:px-12">
        <div className="max-w-reading space-y-4">
          <p>
            OddsFox is a static website. It sets no cookies, runs no analytics, and loads no third-party scripts, fonts, or
            trackers.
          </p>
          <p>
            The site has no accounts, forms, or stored personal data. Its report files are plain static files. The hosting
            provider, Vercel, may keep standard server logs, such as IP addresses and request times, as part of serving the site.
            OddsFox adds no tracking on top of that.
          </p>
        </div>
      </div>
    </article>
  );
}
