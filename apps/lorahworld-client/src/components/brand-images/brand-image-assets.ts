import { readFile } from "node:fs/promises";
import { join } from "node:path";
import type { ImageResponseOptions } from "next/server";

type BrandImageFont = NonNullable<ImageResponseOptions["fonts"]>[number];

/** The family name the brand images set their text in. */
export const BRAND_IMAGE_FONT_FAMILY = "Cinzel";

const APP_DIR: string = join(process.cwd(), "src", "app");

/**
 * Cinzel for `next/og`, read from `app/fonts/`. Satori can't read the WOFF2
 * variable font `next/font/local` serves the pages, so the regular and bold
 * weights sit beside it as static WOFF instances cut from that same file
 * (the same Latin subset, so no glyph sends satori to a font CDN).
 */
export async function loadBrandImageFonts(): Promise<BrandImageFont[]> {
  const [regular, bold] = await Promise.all([
    readFile(join(APP_DIR, "fonts", "cinzel-latin-400-normal.woff")),
    readFile(join(APP_DIR, "fonts", "cinzel-latin-700-normal.woff")),
  ]);
  return [
    { name: BRAND_IMAGE_FONT_FAMILY, data: regular, weight: 400, style: "normal" },
    { name: BRAND_IMAGE_FONT_FAMILY, data: bold, weight: 700, style: "normal" },
  ];
}

/** The unicorn of the favicon (`app/icon.png`), as a data URI for an `<img>`. */
export async function loadUnicornIconDataUri(): Promise<string> {
  const png: Buffer = await readFile(join(APP_DIR, "icon.png"));
  return `data:image/png;base64,${png.toString("base64")}`;
}
