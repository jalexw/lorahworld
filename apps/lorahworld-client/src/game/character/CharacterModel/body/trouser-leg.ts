import type { BufferGeometry } from "three";
import type { ILimbSegmentRadii } from "@lorahworld/common/player";
import type { LegHem, TrouserFit } from "@/game/equipment/legwear-styles";
import {
  createLimbGeometry,
  shinRadius,
  thighRadius,
  trouserShinRadius,
} from "./limb-geometry";

/** The two turned segments of a leg: hip to knee, knee to ankle. */
export type LegSegmentId = "thigh" | "shin";

/** How far a partial trouser leg stands off the bare limb under it. */
const TROUSER_SHELL_EASE: number = 0.012;
/** How far a partial trouser leg's cuff flares out at its hem. */
const TROUSER_CUFF_FLARE: number = 0.016;
/** How much wider than the knee a flared trouser leg is at the ankle. */
const FLARED_CUFF_WIDENING: number = 0.28;

/** The bare limb segment: the chubby thigh, or the shin with its calf. */
export function bareLegRadius(
  segment: LegSegmentId,
  radii: ILimbSegmentRadii,
): (t: number) => number {
  return segment === "thigh" ? thighRadius(radii) : shinRadius(radii);
}

/**
 * A trouser leg over the segment in a fit. Every cut fills the thigh the
 * same; below the knee a straight leg hangs as a tube, a fitted one hugs
 * the calf down to the ankle, and a flared one widens into a bell.
 */
export function trouserLegRadius(
  segment: LegSegmentId,
  fit: TrouserFit,
  radii: ILimbSegmentRadii,
): (t: number) => number {
  if (segment === "thigh") {
    return thighRadius(radii);
  }
  switch (fit) {
    case "straight":
      return trouserShinRadius(radii);
    case "fitted": {
      const calf = shinRadius(radii);
      return (t: number): number => calf(t) + 0.004;
    }
    case "flared":
      return (t: number): number => {
        const s: number = Math.max(0, Math.min(1, (t - 0.2) / 0.8));
        const eased: number = s * s * (3 - 2 * s);
        return radii.top * (1.0 + FLARED_CUFF_WIDENING * Math.pow(eased, 1.3));
      };
  }
}

/**
 * How much of a segment a hem covers, 0 (bare) to 1 (all of it): the thigh
 * takes the first unit of the hem, the shin the second.
 */
export function trouserLegCover(segment: LegSegmentId, hem: LegHem): number {
  const along: number = segment === "thigh" ? hem : hem - 1;
  return Math.max(0, Math.min(1, along));
}

/**
 * A trouser leg ending partway down a segment (shorts over the thigh): a
 * shell from the near joint to `cover` of the way along, standing just off
 * the bare limb drawn under it and flaring a little at the cuff. Built up
 * +y like every limb segment.
 */
export function createTrouserCuffGeometry(
  length: number,
  worn: (t: number) => number,
  cover: number,
): BufferGeometry {
  return createLimbGeometry(length * cover, (t: number): number => {
    const cuff: number = Math.max(0, (t - 0.6) / 0.4);
    return worn(t * cover) + TROUSER_SHELL_EASE + TROUSER_CUFF_FLARE * cuff * cuff;
  });
}
