import type { Metadata } from "next";
import Link from "next/link";
import { SiteHeader } from "@/components/site-chrome";
import { FoundationFooter } from "@/design/FoundationFooter";
import { roboto } from "@/lib/fonts";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "OddsFox by Trilemma Foundation", template: "%s | OddsFox by Trilemma Foundation" },
  description: "OddsFox uses real trading data to help everyday investors, especially young adults and first-time traders, understand the risks of sports betting on prediction markets.",
  // Safari otherwise turns the digits in the footer into a phone link.
  formatDetection: { telephone: false },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={`${roboto.variable} font-sans antialiased`}>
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
