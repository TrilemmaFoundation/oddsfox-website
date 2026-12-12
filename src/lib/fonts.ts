import localFont from "next/font/local";

// The latin subset of Roboto (see public/fonts/SUBSET.md). Used by the root layout.
export const roboto = localFont({
  src: "../../public/fonts/Roboto-latin-wght.woff2",
  weight: "100 900",
  style: "normal",
  display: "swap",
  variable: "--font-roboto",
});
