import {
  getWornItemColor,
  getWornItemPattern,
  type IWearablePattern,
  type IWornItem,
} from "@lorahworld/common/Equipment";
import type { RGB } from "@/game/world/textures/pixel-textures";
import type { IFabricColors } from "./fabric-pattern-tiles";

/**
 * How big one tile of a fabric print is on a garment, in rig units: the
 * garments' texture coordinates count in tiles (`fabric-uv.ts`), so a print
 * is the same size on a sleeve, a bodice and a skirt's hem.
 */
export const FABRIC_TILE_SPAN: number = 0.21;

/**
 * The cloth a worn piece is drawn in: its colour (the dye, or its default)
 * and the print on it, if any — the print's motif in its own colours over
 * that colour.
 */
export interface IFabric {
  readonly color: string;
  readonly pattern: IWearablePattern | null;
}

export function getWornFabric(worn: IWornItem): IFabric {
  return { color: getWornItemColor(worn), pattern: getWornItemPattern(worn) };
}

/** `#rrggbb` as bytes. */
export function hexToRgb(hex: string): RGB {
  const value: number = Number.parseInt(hex.replace("#", "").slice(0, 6), 16);
  return [(value >> 16) & 0xff, (value >> 8) & 0xff, value & 0xff];
}

/**
 * The colours a print is drawn in: its motif over the cloth's colour, and
 * a detail colour — the pattern's own, or the motif's halfway to white.
 */
export function resolveFabricColors(color: string, pattern: IWearablePattern): IFabricColors {
  const accent: RGB = hexToRgb(pattern.accent_color);
  const detail: RGB = pattern.detail_color
    ? hexToRgb(pattern.detail_color)
    : [(accent[0] + 255) / 2, (accent[1] + 255) / 2, (accent[2] + 255) / 2];
  return { ground: hexToRgb(color), accent, detail };
}
