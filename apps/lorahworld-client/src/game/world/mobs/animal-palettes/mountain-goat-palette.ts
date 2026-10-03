import {
  MOUNTAIN_GOAT_VARIANTS,
  type MountainGoatVariantId,
} from "@lorahworld/common/Combat";
import { resolveMobPalette } from "./resolve-mob-palette";

export interface IMountainGoatPalette {
  readonly coat: string;
  /** The shaggy beard, the leggings of long hair and the tail tuft. */
  readonly shag: string;
  readonly horn: string;
  readonly hoof: string;
  readonly nose: string;
  /** Amber, so they show on a dark coat. */
  readonly eye: string;
}

export const MOUNTAIN_GOAT_PALETTES: Readonly<
  Record<MountainGoatVariantId, IMountainGoatPalette>
> = {
  // The goat of the peaks: shaggy white, black horns and hooves
  white: {
    coat: "#f0ece2",
    shag: "#ddd6c8",
    horn: "#2a2522",
    hoof: "#2a2522",
    nose: "#3a3330",
    eye: "#b8892e",
  },
  grey: {
    coat: "#9c9890",
    shag: "#85817a",
    horn: "#3a3532",
    hoof: "#2a2522",
    nose: "#2e2a28",
    eye: "#b8892e",
  },
  brown: {
    coat: "#7f5a3c",
    shag: "#67482f",
    horn: "#2e2722",
    hoof: "#231c18",
    nose: "#231c18",
    eye: "#b8892e",
  },
  // Pale horns, so they show against the coat
  black: {
    coat: "#2c2826",
    shag: "#3e3936",
    horn: "#8a7f70",
    hoof: "#1a1716",
    nose: "#141211",
    eye: "#b8892e",
  },
};

/** The palette a mountain goat of this variant is drawn in (the default's if unknown). */
export function getMountainGoatPalette(variant_id: string | undefined): IMountainGoatPalette {
  return resolveMobPalette(
    MOUNTAIN_GOAT_PALETTES,
    variant_id,
    MOUNTAIN_GOAT_VARIANTS[0].variant_id,
  );
}
