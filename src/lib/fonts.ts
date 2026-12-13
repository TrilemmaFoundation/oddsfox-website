import localFont from "next/font/local";

// The latin subset of Roboto (see public/fonts/SUBSET.md). Used by the Foundation header and footer only.
export const roboto = localFont({
  src: "../../public/fonts/Roboto-latin-wght.woff2",
  weight: "100 900",
  style: "normal",
  display: "swap",
  variable: "--font-roboto",
});

// Brand fonts for the page body (see public/fonts/SUBSET.md): Inter for body text and button text.
export const inter = localFont({
  src: [
    { path: "../../public/fonts/inter-latin-400-normal.woff2", weight: "400", style: "normal" },
    { path: "../../public/fonts/inter-latin-600-normal.woff2", weight: "600", style: "normal" },
  ],
  display: "swap",
  variable: "--font-inter",
});

// Poppins for titles, figures, terms and labels.
export const poppins = localFont({
  src: [
    { path: "../../public/fonts/poppins-latin-600-normal.woff2", weight: "600", style: "normal" },
    { path: "../../public/fonts/poppins-latin-700-normal.woff2", weight: "700", style: "normal" },
  ],
  display: "swap",
  variable: "--font-poppins",
});
