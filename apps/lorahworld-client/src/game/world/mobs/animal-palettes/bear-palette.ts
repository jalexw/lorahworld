import { BEAR_VARIANTS, type BearVariantId } from "@lorahworld/common/Combat";
import { resolveMobPalette } from "./resolve-mob-palette";

export interface IBearPalette {
  readonly fur: string;
  /** The muzzle, a shade off the coat. */
  readonly muzzle: string;
  readonly paw: string;
  readonly nose: string;
  readonly eye: string;
}

export const BEAR_PALETTES: Readonly<Record<BearVariantId, IBearPalette>> = {
  brown: {
    fur: "#5e3b22",
    muzzle: "#8a6440",
    paw: "#3a2415",
    nose: "#151010",
    eye: "#0b0908",
  },
  // Black coat, tan muzzle
  black: {
    fur: "#1f1b19",
    muzzle: "#8c6a47",
    paw: "#121010",
    nose: "#0d0b0b",
    eye: "#0b0908",
  },
  cinnamon: {
    fur: "#95562b",
    muzzle: "#c08d5e",
    paw: "#5c3419",
    nose: "#151010",
    eye: "#0b0908",
  },
  // The spirit bear
  white: {
    fur: "#ece3cf",
    muzzle: "#d6c8ab",
    paw: "#a8997c",
    nose: "#2a2320",
    eye: "#16110f",
  },
};

/** The palette a bear of this variant is drawn in (the default's if unknown). */
export function getBearPalette(variant_id: string | undefined): IBearPalette {
  return resolveMobPalette(BEAR_PALETTES, variant_id, BEAR_VARIANTS[0].variant_id);
}
