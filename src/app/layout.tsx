import type { Metadata } from "next";
import Link from "next/link";
import { SiteHeader } from "@/components/site-chrome";
import { FoundationFooter } from "@/design/FoundationFooter";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "OddsFox by Trilemma Foundation", template: "%s | OddsFox by Trilemma Foundation" },
  description: "OddsFox uses real trading data to help everyday investors, especially young adults and first-time traders, understand the risks of sports betting on prediction markets.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        {/* Body and display faces, declared by the design contract (src/design/tokens.css). */}
        <link rel="preload" as="font" type="font/woff2" crossOrigin="anonymous" href="/foundation/fonts/poppins-latin-700-normal.woff2" />
        <link rel="preload" as="font" type="font/woff2" crossOrigin="anonymous" href="/foundation/fonts/inter-latin-400-normal.woff2" />
      </head>
      <body className="font-sans antialiased">
        <a href="#main" className="skip-link">
          Skip to content
        </a>
        <SiteHeader />
        <main id="main" tabIndex={-1} className="pt-[var(--foundation-shell-height,var(--tf-header-height))]">
          {children}
        </main>
        {/* The footer has no interactivity, so it stays server-rendered out of the client bundle the header needs. */}
        <FoundationFooter id="site-footer" LinkComponent={Link} />
      </body>
    </html>
  );
}
