import type { NextConfig } from "next";

// Next's dev runtime evaluates code at runtime, so 'unsafe-eval' is allowed in development only.
const csp = [
  "default-src 'self'",
  "img-src 'self' data:",
  "style-src 'self' 'unsafe-inline'",
  `script-src 'self' 'unsafe-inline'${process.env.NODE_ENV === "development" ? " 'unsafe-eval'" : ""}`,
  "base-uri 'self'",
  "form-action 'none'",
  "frame-ancestors 'none'",
].join("; ");

const config: NextConfig = {
  poweredByHeader: false,
  // Lets the e2e suite build fixture variants without overwriting the served build.
  distDir: process.env.ODDSFOX_DIST_DIR ?? ".next",
  // The Polymarket pages were merged into the shared World Cup pages. These URLs were public, so they redirect.
  async redirects() {
    return [
      { source: "/world-cup-2026/polymarket", destination: "/world-cup-2026#polymarket", permanent: true },
      { source: "/world-cup-2026/polymarket/methods", destination: "/world-cup-2026/methods#polymarket", permanent: true },
    ];
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Content-Security-Policy", value: csp },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "DENY" },
        ],
      },
    ];
  },
};

export default config;
