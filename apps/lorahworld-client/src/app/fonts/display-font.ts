import localFont from "next/font/local";

/**
 * Cinzel (SIL OFL 1.1, see `Cinzel-OFL.txt`): the carved, inscriptional
 * capitals of the game's titles and headings — the title screen, the loading
 * screen, the lobby's chrome and the in-game dialogs all set their names in it.
 *
 * The variable-weight (400–900) Latin subset is committed beside this file
 * and bundled by `next/font/local`, so building the client never reaches out
 * to a font CDN (`next/font/google` would download it at build time and fail
 * a build without network access). Glyphs outside the subset fall back to
 * the serif stack one character at a time.
 *
 * The font is exposed as the `--font-display` CSS variable on <html>; use it
 * through Tailwind's `font-display` family (tailwind.config.ts).
 */
const displayFont = localFont({
  src: "./cinzel-latin-wght-normal.woff2",
  weight: "400 900",
  style: "normal",
  display: "swap",
  variable: "--font-display",
  fallback: ["Georgia", "Times New Roman", "serif"],
  adjustFontFallback: "Times New Roman",
});

export default displayFont;
