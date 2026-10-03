import { RABBIT_VARIANTS, type RabbitVariantId } from "@lorahworld/common/Combat";
import { resolveMobPalette } from "./resolve-mob-palette";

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
