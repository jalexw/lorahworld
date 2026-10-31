// fence-block-appearance.ts
//
// How the `fence` shape looks (the oak fence, see the common package's
// fence-block-types.ts). The block itself is only its post: a squared oak
// post up the middle of the cell under a lighter cap. Its rails depend on
// its neighbours (`fenceJoinedSides`), so they are not part of the block's
// instance: `FenceRails` draws them as instances of one rail pair, a pair
// of boards running out from a post's middle along +x, stretched to the
// next post (a block) or to the wall it meets (half a block) and turned to
// the side. A held or dropped fence is a little section of it instead —
// two posts and their rails — so it reads as a fence in the hand.
// Vertex-coloured parts merged into one geometry each, all inside the cell.

import { BoxGeometry, MeshStandardMaterial, type BufferGeometry } from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { BLOCK_TYPE_COLORS } from "./block-colors";
import { paintGeometry } from "./paint-geometry";

export const FENCE_POST_COLOR = BLOCK_TYPE_COLORS.OAK_FENCE;
export const FENCE_CAP_COLOR = "#A4743F";
export const FENCE_RAIL_COLOR = "#A67A4A";

/** How wide the post is, and how high it stands under its cap. */
export const FENCE_POST_WIDTH = 0.24 as const satisfies number;
export const FENCE_POST_HEIGHT = 0.94 as const satisfies number;
const FENCE_CAP_WIDTH = 0.28;
const FENCE_CAP_HEIGHT = 0.06;

/** The middle heights of the two rails, and each board's section. */
export const FENCE_RAIL_HEIGHTS = [0.36, 0.76] as const satisfies readonly number[];
export const FENCE_RAIL_THICKNESS = 0.07 as const satisfies number;
export const FENCE_RAIL_DEPTH = 0.13 as const satisfies number;

function part(
  size: readonly [number, number, number],
  at: readonly [number, number, number],
  color: string,
): BufferGeometry {
  const box = new BoxGeometry(size[0], size[1], size[2]).toNonIndexed();
  box.translate(at[0], at[1], at[2]);
  return paintGeometry(box, color);
}

function merge(parts: BufferGeometry[], what: string): BufferGeometry {
  const merged = mergeGeometries(parts, false);
  if (!merged) {
    throw new Error(`Failed to merge ${what} geometries`);
  }
  parts.forEach((piece) => piece.dispose());
  merged.computeBoundingSphere();
  return merged;
}

/** A post of `width` at (x, z), standing on the cell floor under its cap. */
function postParts(x: number, z: number, width: number): BufferGeometry[] {
  const cap: number = width + (FENCE_CAP_WIDTH - FENCE_POST_WIDTH);
  return [
    part([width, FENCE_POST_HEIGHT, width], [x, FENCE_POST_HEIGHT / 2, z], FENCE_POST_COLOR),
    part([cap, FENCE_CAP_HEIGHT, cap], [x, FENCE_POST_HEIGHT + FENCE_CAP_HEIGHT / 2, z], FENCE_CAP_COLOR),
  ];
}

/** Both rails between `from` and `to` along x. */
function railParts(from: number, to: number): BufferGeometry[] {
  return FENCE_RAIL_HEIGHTS.map((y) =>
    part([to - from, FENCE_RAIL_DEPTH, FENCE_RAIL_THICKNESS], [(from + to) / 2, y, 0], FENCE_RAIL_COLOR),
  );
}

/** The fence block: its post alone, on the cell floor. */
export function createFencePostGeometry(): BufferGeometry {
  return merge(postParts(0, 0, FENCE_POST_WIDTH), "fence post");
}

/** One rail pair, a block long from the origin along +x (stretched and turned per rail). */
export function createFenceRailGeometry(): BufferGeometry {
  return merge(railParts(0, 1), "fence rail");
}

/** Two posts and the rails between them, inside the cell: the fence held or dropped. */
export function createFenceSectionGeometry(): BufferGeometry {
  const post_x = 0.34;
  const width = 0.18;
  return merge(
    [...postParts(-post_x, 0, width), ...postParts(post_x, 0, width), ...railParts(-post_x, post_x)],
    "fence section",
  );
}

/** The fence's material: its oak in baked-in colours, flat-shaded. */
export function createFenceMaterial(): MeshStandardMaterial {
  return new MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.95,
    flatShading: true,
  });
}
