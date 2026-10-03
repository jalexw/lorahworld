import { TURKEY_VARIANTS, type TurkeyVariantId } from "@lorahworld/common/Combat";
import { resolveMobPalette } from "./resolve-mob-palette";

export interface ITurkeyPalette {
  /** The body's plumage. */
  readonly body: string;
  /** The breast's sheen, a shade brighter than the body. */
  readonly breast: string;
  readonly wing: string;
  /** The tail fan's feathers: their length, the dark band across them and their tips. */
  readonly tail: string;
  readonly tailBand: string;
  readonly tailTip: string;
  /** The bare skin of the head and the red neck, wattle and snood. */
  readonly head: string;
  readonly neck: string;
  readonly wattle: string;
  readonly beak: string;
  readonly leg: string;
  readonly eye: string;
}

/** The bare parts every turkey shares, whatever its plumage. */
const TURKEY_BARE_PARTS = {
  head: "#c3cfe2",
  neck: "#b8444e",
  wattle: "#c8283a",
  beak: "#d9c49a",
  leg: "#c5876a",
  eye: "#111111",
} as const;

export const TURKEY_PALETTES: Readonly<Record<TurkeyVariantId, ITurkeyPalette>> = {
  // The wild turkey: dark bronze with a coppery sheen, its fan barred
  // black and tipped buff
  bronze: {
    ...TURKEY_BARE_PARTS,
    body: "#4a3326",
    breast: "#7a5a2e",
    wing: "#5c4231",
    tail: "#6b4a2e",
    tailBand: "#231812",
    tailTip: "#d8b98a",
  },
  slate: {
    ...TURKEY_BARE_PARTS,
    body: "#56606a",
    breast: "#7a8591",
    wing: "#6c7680",
    tail: "#636c75",
    tailBand: "#2e3338",
    tailTip: "#c9ced3",
  },
  white: {
    ...TURKEY_BARE_PARTS,
    body: "#efeae0",
    breast: "#faf7f1",
    wing: "#ddd5c6",
    tail: "#eae3d6",
    tailBand: "#d2c9b8",
    tailTip: "#ffffff",
  },
};

/** The palette a turkey of this variant is drawn in (the default's if unknown). */
export function getTurkeyPalette(variant_id: string | undefined): ITurkeyPalette {
  return resolveMobPalette(TURKEY_PALETTES, variant_id, TURKEY_VARIANTS[0].variant_id);
}
