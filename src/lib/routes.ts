import type { Venue } from "./editions";

// Shared routes and venue order. This module imports nothing at runtime (the Venue import is
// type-only), so client components can use it without pulling the build-time edition loader
// (node:fs/crypto) into the browser bundle. Everything a page says about a venue by name
// still lives in ./venues.
export const ROUTES = { report: "/world-cup-2026", methods: "/world-cup-2026/methods" } as const;

export const VENUE_ORDER: Venue[] = ["kalshi", "polymarket"];
