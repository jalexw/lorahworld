import { PENGUIN_VARIANTS, type PenguinVariantId } from "@lorahworld/common/Combat";
import { resolveMobPalette } from "./resolve-mob-palette";

export interface IPenguinPalette {
  /** The back, head and flippers. */
  readonly back: string;
  readonly belly: string;
  /** The upper breast, where the belly blushes toward the patches. */
  readonly bib: string;
  /** The patches at the sides of the head: an emperor's cheeks, a gentoo's brows. */
  readonly patch: string;
  /** The bill, and the stripe along its lower edge. */
  readonly beak: string;
  readonly beakStripe: string;
  readonly feet: string;
  readonly eye: string;
}

export const PENGUIN_PALETTES: Readonly<Record<PenguinVariantId, IPenguinPalette>> = {
  // Blue-black, golden cheeks blushing into its breast, a dark bill with
  // an orange stripe
  emperor: {
    back: "#1d2230",
    belly: "#f4f1ea",
    bib: "#f7e3a6",
    patch: "#f2b33d",
    beak: "#2a2a2e",
    beakStripe: "#e8803a",
    feet: "#2b2b30",
    eye: "#0d0d10",
  },
  // White brows, an orange bill and orange feet
  gentoo: {
    back: "#262a31",
    belly: "#f6f4ef",
    bib: "#f6f4ef",
    patch: "#ffffff",
    beak: "#e8572a",
    beakStripe: "#e8572a",
    feet: "#f08a3a",
    eye: "#0d0d10",
  },
};

/** The palette a penguin of this variant is drawn in (the default's if unknown). */
export function getPenguinPalette(variant_id: string | undefined): IPenguinPalette {
  return resolveMobPalette(PENGUIN_PALETTES, variant_id, PENGUIN_VARIANTS[0].variant_id);
}
