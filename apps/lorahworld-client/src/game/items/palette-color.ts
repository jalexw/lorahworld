// palette-color.ts — reading a hotbar icon's palette as model colours, so
// a held model is painted from the very colours its icon is drawn with.

import type { SpritePalette } from "@/game/world/textures/sprite-raster";

/** The palette key's colour as a CSS hex string (`#rrggbb`, sRGB). */
export function paletteHex(palette: SpritePalette, key: string): string {
  const color = palette[key];
  if (!color) {
    throw new Error(`Palette has no colour '${key}'`);
  }
  return `#${color
    .slice(0, 3)
    .map((channel) => channel.toString(16).padStart(2, "0"))
    .join("")}`;
}
