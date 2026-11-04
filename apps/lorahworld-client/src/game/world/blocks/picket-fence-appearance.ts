// picket-fence-appearance.ts
//
// How the `picket_fence` shape looks (the white picket fence, see the
// common package's fence-block-types.ts) — the oak fence's way
// (fence-block-appearance.ts) in white-painted birch: the block itself is
// its post, a slim square post up the middle of the cell under a pointed
// top; its rails are drawn by `FenceRails` from its neighbours, each a
// block-long run along +x of two slim rails with three pointed pickets
// standing on them, stretched to the next post or half a block into a wall
// and turned to the side. Held or dropped it is a little section — two
// posts with a picket and the rails between. Vertex-coloured parts merged
// into one geometry each, all inside the cell.

import { BoxGeometry, ConeGeometry, type BufferGeometry } from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { paintGeometry } from "./paint-geometry";

/** The paint: white on the faces, a soft grey-cream where it is shaded. */
export const PICKET_WHITE_COLOR = "#F6F3EC" as const satisfies string;
export const PICKET_SHADE_COLOR = "#DDD6C8" as const satisfies string;

/** The post: how wide, and how high its square shaft stands under the point. */
export const PICKET_POST_WIDTH = 0.16 as const satisfies number;
export const PICKET_POST_HEIGHT = 0.86 as const satisfies number;
/** The pickets between posts: their width, thickness and height to the point's foot. */
export const PICKET_WIDTH = 0.12 as const satisfies number;
export const PICKET_THICKNESS = 0.04 as const satisfies number;
export const PICKET_HEIGHT = 0.72 as const satisfies number;
/** How tall the points are. */
const POINT_HEIGHT = 0.1;
/** The rails' middle heights, and their section. */
export const PICKET_RAIL_HEIGHTS = [0.24, 0.6] as const satisfies readonly number[];
const RAIL_DEPTH = 0.07;
const RAIL_THICKNESS = 0.04;
/** Where the pickets stand along a block-long run (the posts at 0 and 1). */
export const PICKETS_ALONG_RUN = [0.25, 0.5, 0.75] as const satisfies readonly number[];

function box(size: readonly [number, number, number], at: readonly [number, number, number], color: string): BufferGeometry {
  const geometry = new BoxGeometry(size[0], size[1], size[2]).toNonIndexed();
  geometry.translate(at[0], at[1], at[2]);
  return paintGeometry(geometry, color);
}

/** A square-based point `width` by `depth`, its foot at `y`. */
function point(width: number, depth: number, at: readonly [number, number, number]): BufferGeometry {
  // A four-sided cone turned so its base's edges run along the axes
  const cone = new ConeGeometry(Math.SQRT1_2, POINT_HEIGHT, 4).toNonIndexed();
  cone.rotateY(Math.PI / 4);
  cone.scale(width, 1, depth);
  cone.translate(at[0], at[1] + POINT_HEIGHT / 2, at[2]);
  return paintGeometry(cone, PICKET_WHITE_COLOR);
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

/** A post of `width` at (x, z): its shaft and its point. */
function postParts(x: number, z: number, width: number): BufferGeometry[] {
  return [
    box([width, PICKET_POST_HEIGHT, width], [x, PICKET_POST_HEIGHT / 2, z], PICKET_WHITE_COLOR),
    point(width, width, [x, PICKET_POST_HEIGHT, z]),
  ];
}

/** A picket at `x` along the run. */
function picketParts(x: number, width: number = PICKET_WIDTH): BufferGeometry[] {
  return [
    box([width, PICKET_HEIGHT, PICKET_THICKNESS], [x, PICKET_HEIGHT / 2, RAIL_DEPTH / 2], PICKET_WHITE_COLOR),
    point(width, PICKET_THICKNESS, [x, PICKET_HEIGHT, RAIL_DEPTH / 2]),
  ];
}

/** Both rails between `from` and `to` along x, a touch shaded (they sit behind the pickets). */
function railParts(from: number, to: number): BufferGeometry[] {
  return PICKET_RAIL_HEIGHTS.map((y) =>
    box([to - from, RAIL_DEPTH, RAIL_THICKNESS], [(from + to) / 2, y, 0], PICKET_SHADE_COLOR),
  );
}

/** The picket fence block: its post alone, on the cell floor. */
export function createPicketFencePostGeometry(): BufferGeometry {
  return merge(postParts(0, 0, PICKET_POST_WIDTH), "picket fence post");
}

/** One run, a block long from the origin along +x: the rails and the pickets on them. */
export function createPicketFenceRailGeometry(): BufferGeometry {
  return merge([...railParts(0, 1), ...PICKETS_ALONG_RUN.flatMap((x) => picketParts(x))], "picket fence rail");
}

/** Two posts with a picket and the rails between them, inside the cell: the fence held or dropped. */
export function createPicketFenceSectionGeometry(): BufferGeometry {
  const post_x = 0.34;
  return merge(
    [
      ...postParts(-post_x, 0, 0.13),
      ...postParts(post_x, 0, 0.13),
      ...railParts(-post_x, post_x),
      ...picketParts(-0.12, 0.1),
      ...picketParts(0.12, 0.1),
    ],
    "picket fence section",
  );
}
