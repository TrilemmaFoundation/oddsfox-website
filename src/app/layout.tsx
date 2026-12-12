import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "OddsFox", template: "%s | OddsFox" },
  description: "OddsFox analyzes prediction markets and publishes dated editions on who lost money on Kalshi.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="bg-white font-sans text-neutral-900 antialiased">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:bg-white focus:px-3 focus:py-2 focus:underline"
        >
          Skip to content
        </a>
        <header className="border-b border-neutral-200">
          <nav aria-label="Site" className="mx-auto flex max-w-3xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-4">
            <Link href="/" className="font-serif text-xl font-semibold underline-offset-4 hover:underline">
              OddsFox
            </Link>
            <Link href="/world-cup-2026" className="text-sm underline-offset-4 hover:underline">
              2026 World Cup
            </Link>
            <Link href="/world-cup-2026/methods" className="text-sm underline-offset-4 hover:underline">
              Methods
            </Link>
            <Link href="/privacy" className="text-sm underline-offset-4 hover:underline">
              Privacy
            </Link>
          </nav>
        </header>
        <main id="main" className="mx-auto max-w-3xl space-y-12 px-4 py-10">
          {children}
        </main>
        <footer className="mx-auto max-w-3xl space-y-2 px-4 pb-10 text-sm text-neutral-700">
          <p>Published by the Trilemma Foundation. The code is MIT licensed.</p>
          <p>
            The figures are aggregates derived from Kalshi&apos;s public market data. Quoted third-party figures belong to their
            cited sources.
          </p>
        </footer>
      </body>
    </html>
  );
}
