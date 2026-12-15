import localFont from "next/font/local";

// The latin subset of Roboto (see public/fonts/SUBSET.md), as loaded by the other
// Foundation hosts on design contract 2.x. The chrome sets its own Roboto stack;
// hosts load the face. Used by the root layout.
export const roboto = localFont({
  src: "../../public/fonts/Roboto-latin-wght.woff2",
  weight: "100 900",
  style: "normal",
  display: "swap",
  variable: "--font-roboto",
});
