import type { Metadata } from "next";
import { SiteFooter, SiteHeader } from "@/components/site-chrome";
import { inter, poppins, roboto } from "@/lib/fonts";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "OddsFox by Trilemma Foundation", template: "%s | OddsFox by Trilemma Foundation" },
  description: "OddsFox, by the Trilemma Foundation, analyzes prediction markets and publishes dated editions on who lost money on Kalshi.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={`${roboto.variable} ${inter.variable} ${poppins.variable} font-sans antialiased`}>
        <a href="#main" className="skip-link">
          Skip to content
        </a>
        <SiteHeader />
        <main id="main" className="pt-[var(--foundation-shell-height,var(--tf-header-height))]">
          {children}
          <div className="mx-auto max-w-content space-y-2 px-6 pb-12 text-slate sm:px-12">
            <p>Published by the Trilemma Foundation. The code is MIT licensed.</p>
            <p>
              The figures are aggregates derived from Kalshi&apos;s public market data. Quoted third-party figures belong to their
              cited sources.
            </p>
          </div>
        </main>
        <SiteFooter />
      </body>
    </html>
  );
}
