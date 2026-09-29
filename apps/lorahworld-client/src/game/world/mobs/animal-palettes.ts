// animal-palettes.ts
//
// The colours each variant of a mob type is drawn in. Which variants a type
// has lives in the common registry (`MobTypeDefinition.variants`); how each
// one looks lives here, keyed by the common package's variant id unions, so
// a variant added there fails to typecheck until it is given a palette.

import {
  BEAR_VARIANTS,
  RABBIT_VARIANTS,
  TURKEY_VARIANTS,
  type BearVariantId,
  type RabbitVariantId,
  type TurkeyVariantId,
} from "@lorahworld/common/Combat";

/**
 * The palette a model draws a mob in: the one for its variant id, or the
 * default's for a missing or unknown id (a mob from before its type had
 * variants, or a variant this client has never heard of).
 */
export function resolveMobPalette<TVariantId extends string, TPalette>(
  palettes: Readonly<Record<TVariantId, TPalette>>,
  variant_id: string | undefined,
  default_variant_id: TVariantId,
): TPalette {
  if (variant_id !== undefined && Object.hasOwn(palettes, variant_id)) {
    return palettes[variant_id as TVariantId];
  }
  return palettes[default_variant_id];
}

export interface IRabbitPalette {
  readonly fur: string;
  /** Chest, muzzle and front paws. */
  readonly paleFur: string;
  readonly tail: string;
  readonly eye: string;
  readonly nose: string;
}

export const RABBIT_PALETTES: Readonly<Record<RabbitVariantId, IRabbitPalette>> = {
  brown: {
    fur: "#a38b6d",
    paleFur: "#e7dccb",
    tail: "#f7f4ec",
    eye: "#111111",
    nose: "#d98a95",
  },
  grey: {
    fur: "#8d8a85",
    paleFur: "#d8d5cf",
    tail: "#f4f2ee",
    eye: "#111111",
    nose: "#c98590",
  },
  black: {
    fur: "#2b2624",
    paleFur: "#4d4540",
    tail: "#e6e0d6",
    eye: "#0a0808",
    nose: "#b87580",
  },
  // An albino: red-eyed
  white: {
    fur: "#f2eee6",
    paleFur: "#fbf9f4",
    tail: "#ffffff",
    eye: "#a3243a",
    nose: "#e59aa6",
  },
};

/** The palette a rabbit of this variant is drawn in (the default's if unknown). */
export function getRabbitPalette(variant_id: string | undefined): IRabbitPalette {
  return resolveMobPalette(RABBIT_PALETTES, variant_id, RABBIT_VARIANTS[0].variant_id);
}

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
