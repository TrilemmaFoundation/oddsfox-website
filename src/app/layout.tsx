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
        </main>
        <SiteFooter />
      </body>
    </html>
  );
}
