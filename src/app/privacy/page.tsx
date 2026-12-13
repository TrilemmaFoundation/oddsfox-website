import type { Metadata } from "next";

export const metadata: Metadata = { title: "Privacy" };

export default function Privacy() {
  return (
    <article className="mx-auto max-w-reading space-y-4 px-6 py-16 sm:px-12">
      <h1 className="title">Privacy</h1>
      <p>
        OddsFox is a static website. It sets no cookies, runs no analytics, and loads no third-party scripts, fonts, or
        trackers.
      </p>
      <p>
        The site has no accounts, forms, or stored personal data. Its report files are plain static files. The hosting
        provider, Vercel, may keep standard server logs, such as IP addresses and request times, as part of serving the
        site. OddsFox adds no tracking on top of that.
      </p>
    </article>
  );
}
