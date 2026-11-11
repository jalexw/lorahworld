// block-sway-weights.ts
//
// How much of the wind each vertex of a block shape takes, baked into the
// shape's shared geometry as the `aBlockSway` attribute (0 still, 1 the full
// sway) and read by the block weather shader patch
// (`block-weather-shader.ts`):
//
//   - rooted shapes bend from the base — a plant's crossed planes, a crop's
//     stalks (not its soil), a bush's foliage — 0 at the ground rising to 1
//     at the top along a curve, so the stem stays put, the tips swing and a
//     plant never slides off its cell;
//   - a banner's cloth swings from the crossbar it hangs from; the pole,
//     the crossbar and the foot stay;
//   - ivy's outer layer of leaves stirs, the inner one against the stone
//     stays (a heraldic banner flat on a wall hangs still);
//   - a cube is 1 all over: whether it moves is its material's call (leaves
//     rustle, stone does not — see `block-weather-profile.ts`);
//   - every other shape is still.
//
// Pure apart from writing the attribute onto a geometry.

import { Box3, BufferAttribute, type BufferGeometry } from "three";
import type { BlockShape } from "@lorahworld/common/Blocks";
import { TILLED_SOIL_HEIGHT } from "../farm-block-appearance";
import { IVY_INNER_Z, IVY_OUTER_Z } from "../fortress/ivy-geometry";

/** The geometry attribute the shader reads. */
export const BLOCK_SWAY_ATTRIBUTE = "aBlockSway" as const satisfies string;

/** The curve up a rooted shape: the stem barely moves, the tips swing. */
export const SWAY_BEND_EXPONENT = 1.6 as const satisfies number;

/**
 * The banner's cloth (`createBannerGeometry` in castle-block-appearance.ts):
 * it hangs in front of the pole from the crossbar's underside down to the
 * tips of its two tails. `block-sway-weights.test.ts` checks these against
 * the geometry.
 */
export const BANNER_CLOTH_TOP_Y = 0.86 as const satisfies number;
export const BANNER_CLOTH_BOTTOM_Y = 0.32 as const satisfies number;
export const BANNER_CLOTH_MIN_Z = 0.035 as const satisfies number;

const EPSILON = 1e-3;

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value));
}

/** The sway at a share of the way up a rooted shape (0 base, 1 top). */
export function swayBend(share: number): number {
  return Math.pow(clamp01(share), SWAY_BEND_EXPONENT);
}

/** The share of the way up from `base` to `top` a height lies, bent. */
function rootedSway(y: number, base: number, top: number): number {
  return top > base ? swayBend((y - base) / (top - base)) : 0;
}

/**
 * The sway weight of a vertex at (y, z) of a shape's geometry (authored in
 * its cell, standing on y = 0 — a cube centred on the origin), given the
 * geometry's lowest and highest points.
 */
export function blockShapeSwayWeight(
  shape: BlockShape,
  y: number,
  z: number,
  bottom: number,
  top: number,
): number {
  switch (shape) {
    case "cube":
      return 1;
    case "cross":
    case "bush":
    case "berry_bush":
      return rootedSway(y, bottom, top);
    case "crop":
      // The stalks bend from the soil they rise out of
      return rootedSway(y, Math.max(bottom, TILLED_SOIL_HEIGHT), top);
    case "ivy":
      // The outer layer of leaves (see ivy-geometry.ts), not the one on the wall
      return z > (IVY_INNER_Z + IVY_OUTER_Z) / 2 ? 1 : 0;
    case "banner": {
      const onCloth: boolean =
        z >= BANNER_CLOTH_MIN_Z &&
        y >= BANNER_CLOTH_BOTTOM_Y - EPSILON &&
        y <= BANNER_CLOTH_TOP_Y + EPSILON;
      return onCloth
        ? clamp01((BANNER_CLOTH_TOP_Y - y) / (BANNER_CLOTH_TOP_Y - BANNER_CLOTH_BOTTOM_Y))
        : 0;
    }
    default:
      return 0;
  }
}

/** The sway weight of every vertex of a shape's geometry. */
export function computeBlockSwayWeights(shape: BlockShape, geometry: BufferGeometry): Float32Array {
  const position = geometry.getAttribute("position");
  const bounds = new Box3().setFromBufferAttribute(position as BufferAttribute);
  const weights = new Float32Array(position.count);
  for (let i = 0; i < position.count; i++) {
    weights[i] = blockShapeSwayWeight(shape, position.getY(i), position.getZ(i), bounds.min.y, bounds.max.y);
  }
  return weights;
}

/** Bake the sway weights into a shape's (shared) geometry. */
export function setBlockSwayWeights(geometry: BufferGeometry, shape: BlockShape): BufferGeometry {
  geometry.setAttribute(BLOCK_SWAY_ATTRIBUTE, new BufferAttribute(computeBlockSwayWeights(shape, geometry), 1));
  return geometry;
}
