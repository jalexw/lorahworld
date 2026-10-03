import { CAMEL_VARIANTS, type CamelVariantId } from "@lorahworld/common/Combat";
import { resolveMobPalette } from "./resolve-mob-palette";

export interface ICamelPalette {
  readonly coat: string;
  /** The shaggier hair crowning the hump and the tail tuft, a shade darker. */
  readonly shag: string;
  /** The muzzle and lips. */
  readonly muzzle: string;
  /** The broad, padded feet. */
  readonly pad: string;
  readonly eye: string;
}

export const CAMEL_PALETTES: Readonly<Record<CamelVariantId, ICamelPalette>> = {
  tan: {
    coat: "#c9a56b",
    shag: "#a98650",
    muzzle: "#b39060",
    pad: "#5a4535",
    eye: "#120d0a",
  },
  brown: {
    coat: "#8a5e3a",
    shag: "#6c4528",
    muzzle: "#7a5233",
    pad: "#3e2c20",
    eye: "#120d0a",
  },
  white: {
    coat: "#ece0c6",
    shag: "#d4c4a2",
    muzzle: "#ddd0b2",
    pad: "#7a6a58",
    eye: "#120d0a",
  },
};

/** The palette a camel of this variant is drawn in (the default's if unknown). */
export function getCamelPalette(variant_id: string | undefined): ICamelPalette {
  return resolveMobPalette(CAMEL_PALETTES, variant_id, CAMEL_VARIANTS[0].variant_id);
}
