import type { BufferGeometry } from "three";
import {
  createHairLockCapGeometry,
  createHairShellGeometry,
  degrees,
  fadedRadius,
  type HairParting,
  type Hairline,
  mergeHairParts,
  shadeHairPart,
  type ShellRadius,
} from "../hair-geometry";
import { FADE_START, STUBBLE_RADIUS } from "./shared";

/** How much darker the clipped sides are than the hair on top: the scalp shows through. */
export const CLIPPED_SHADE: number = 0.8;
/** How far proud of the clipped shell the locks on top stand. */
const TOP_LIFT: number = 0.012;

export interface FadedCutOptions {
  /** The outside of the hair on top, before it fades. */
  readonly top: ShellRadius;
  /** Where the hair ends at the sides and nape (with sideburns). */
  readonly hairline: Hairline;
  /** In front of this angle from the face the hair stays full to the hairline. */
  readonly fadeFromFace?: number;
  /** Where the locks on top grow from. */
  readonly parting?: HairParting;
  /** The locks on top are combed back off the face (see `createHairLockCapGeometry`). */
  readonly drawnBack?: boolean;
  readonly seed: number;
}

/**
 * The longer hair on top of a faded cut ends where the fade begins (a
 * little below it), or at the style's own hairline over the forehead.
 */
function topHairline(hairline: Hairline): Hairline {
  return (phi: number): number => Math.min(hairline(phi), FADE_START(phi) + degrees(12));
}

/**
 * A faded cut: the sides and back clipped to a smooth, darker shell that
 * thins to stubble at the hairline, under locks on top — so the cut reads
 * as short sides and longer, textured hair above them.
 */
export function createFadedCutGeometry({
  top,
  hairline,
  fadeFromFace = degrees(40),
  parting,
  drawnBack = false,
  seed,
}: FadedCutOptions): BufferGeometry {
  const radius: ShellRadius = fadedRadius(top, STUBBLE_RADIUS, FADE_START, hairline, fadeFromFace);
  return mergeHairParts([
    shadeHairPart(createHairShellGeometry({ radius, hairline }), CLIPPED_SHADE),
    createHairLockCapGeometry({
      radius: (theta: number, phi: number): number => radius(theta, phi) + TOP_LIFT,
      hairline: topHairline(hairline),
      parting,
      drawnBack,
      locks: 30,
      seed,
    }),
  ]);
}
