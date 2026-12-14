import type { Metadata } from "next";
import { SiteFooter, SiteHeader } from "@/components/site-chrome";
import { venueEdition } from "@/lib/venues";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "OddsFox by Trilemma Foundation", template: "%s | OddsFox by Trilemma Foundation" },
  description: "OddsFox, by the Trilemma Foundation, analyzes prediction markets and publishes dated editions on who lost money on Kalshi.",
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
        <SiteHeader polymarket={venueEdition("polymarket") !== null} />
        <main id="main" className="pt-[var(--foundation-shell-height,var(--tf-header-height))]">
          {children}
        </main>
        <SiteFooter />
      </body>
    </html>
  );
}
