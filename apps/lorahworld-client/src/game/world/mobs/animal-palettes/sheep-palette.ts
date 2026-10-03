import { SHEEP_VARIANTS, type SheepVariantId } from "@lorahworld/common/Combat";
import { resolveMobPalette } from "./resolve-mob-palette";

export interface ISheepPalette {
  /** The fleece, and the deeper shade of the puffs tucked beneath it. */
  readonly wool: string;
  readonly woolShade: string;
  /** The bare face, ears and legs. */
  readonly face: string;
  readonly hoof: string;
  /** Amber, so they show on a dark face. */
  readonly eye: string;
}

/** The dark face and legs every fleece is worn over, and the amber eyes. */
const SHEEP_BARE_PARTS = {
  face: "#3a302b",
  hoof: "#1f1a17",
  eye: "#c99a3a",
} as const;

export const SHEEP_PALETTES: Readonly<Record<SheepVariantId, ISheepPalette>> = {
  white: { ...SHEEP_BARE_PARTS, wool: "#f1ede4", woolShade: "#dcd5c7" },
  grey: { ...SHEEP_BARE_PARTS, wool: "#a19d97", woolShade: "#8b8781", face: "#2e2725" },
  brown: { ...SHEEP_BARE_PARTS, wool: "#8a6446", woolShade: "#74533a" },
  // The black sheep of the flock
  black: { ...SHEEP_BARE_PARTS, wool: "#34302e", woolShade: "#282523", face: "#1c1816" },
};

/** The palette a sheep of this variant is drawn in (the default's if unknown). */
export function getSheepPalette(variant_id: string | undefined): ISheepPalette {
  return resolveMobPalette(SHEEP_PALETTES, variant_id, SHEEP_VARIANTS[0].variant_id);
}
