import type { HairStyle } from "@lorahworld/common/player";
import type { BufferGeometry } from "three";
import { ensureHairShade } from "../hair-geometry/shade";

/**
 * How one hair style is drawn. Geometry is authored in head space (see
 * `../hair-geometry.ts`): the head is a sphere of radius 0.7 at the origin
 * and +z is the face. The head group scales it with the appearance's head
 * size and the whole rig with its height, so nothing here depends on either.
 *
 * Builders are memoized (see {@link memoizeGeometry}): one geometry per style
 * is shared by every character wearing it, so the mesh rendering it opts out
 * of react-three-fiber's unmount disposal (`dispose={null}`).
 */
export interface HairStyleDefinition {
  readonly id: HairStyle;
  /** What the character editor's style button says. */
  readonly label: string;
  /** One line for tooltips and docs. */
  readonly description: string;
  /**
   * The hair hangs over the ears (long hair, a bob, an afro): the head
   * leaves them out rather than have them poke through it.
   */
  readonly coversEars?: boolean;
  /**
   * The style's geometry, coloured with the appearance's hair colour, or
   * null for no hair at all.
   */
  readonly getGeometry: () => BufferGeometry | null;
}

/**
 * Build a style's geometry on first use and hand the same instance back
 * afterwards — always shaded (see `hair-geometry/shade.ts`), so every
 * style is drawn by the one vertex-coloured hair material.
 */
export function memoizeGeometry(
  build: () => BufferGeometry,
): () => BufferGeometry {
  let cached: BufferGeometry | null = null;

  return function getGeometry(): BufferGeometry {
    cached ??= ensureHairShade(build());
    return cached;
  };
}

export default HairStyleDefinition;
