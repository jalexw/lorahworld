// trellis-geometry.ts
//
// The `trellis` shape: a white-painted lattice of laths upright across the
// middle of the cell — five uprights and five cross laths — with a climbing
// rose scrambling up its front (+z, the side the block faces): clusters of
// leaves along a winding stem and pink and rose-red blooms among them, a
// pale heart in each. One vertex-coloured geometry, from the cell floor to
// just under its top, a block wide.

import { IcosahedronGeometry, type BufferGeometry } from "three";
import { box, merge, placed } from "./decor-parts";

export const TRELLIS_LATH_COLOR = "#F2EEE4" as const satisfies string;
export const TRELLIS_STEM_COLOR = "#5E7E3C" as const satisfies string;
export const TRELLIS_LEAF_COLORS = ["#6FA650", "#5C9444"] as const satisfies readonly string[];
export const TRELLIS_BLOOM_COLORS = ["#F48FB1", "#E35D7A", "#F7A8C4"] as const satisfies readonly string[];
export const TRELLIS_BLOOM_HEART_COLOR = "#FCE7A2" as const satisfies string;

/** How far before the lattice (towards its front) the rose grows. */
const ROSE_DEPTH = 0.05;
const LATH_WIDTH = 0.045;
const LATH_THICKNESS = 0.03;
const LATTICE_LINES = [-0.4, -0.2, 0, 0.2, 0.4];
const CROSS_HEIGHTS = [0.15, 0.35, 0.55, 0.75, 0.95];

/** Where the rose's leaves and blooms grow on the lattice: (x, y) and a bloom's colour index, or leaves (-1). */
export const TRELLIS_ROSE: readonly (readonly [x: number, y: number, bloom: number])[] = [
  [-0.3, 0.12, -1], [-0.22, 0.28, -1], [-0.32, 0.4, 0], [-0.12, 0.42, -1], [-0.02, 0.5, -1],
  [0.08, 0.58, 1], [0.2, 0.52, -1], [0.3, 0.66, -1], [0.24, 0.78, 2], [0.1, 0.84, -1],
  [-0.06, 0.78, 0], [-0.2, 0.86, -1], [-0.33, 0.8, 1], [0.36, 0.9, -1], [0.04, 0.9, -1],
  [-0.18, 0.62, 2], [0.32, 0.36, -1], [0.18, 0.3, 0],
];

export function createTrellisGeometry(): BufferGeometry {
  const parts: BufferGeometry[] = [];
  const t: number = LATH_THICKNESS / 2;
  for (const x of LATTICE_LINES) {
    parts.push(box([x - LATH_WIDTH / 2, 0, -t], [x + LATH_WIDTH / 2, 0.98, t], TRELLIS_LATH_COLOR));
  }
  for (const y of CROSS_HEIGHTS) {
    parts.push(box([-0.46, y - LATH_WIDTH / 2, -t - 0.004], [0.46, y + LATH_WIDTH / 2, t + 0.004], TRELLIS_LATH_COLOR));
  }
  // The stem winding up from the foot
  parts.push(box([-0.31, 0, t], [-0.27, 0.32, t + 0.02], TRELLIS_STEM_COLOR));
  TRELLIS_ROSE.forEach(([x, y, bloom], i) => {
    if (bloom < 0) {
      parts.push(placed(new IcosahedronGeometry(0.06, 0), [x, y, t + ROSE_DEPTH], TRELLIS_LEAF_COLORS[i % 2]!));
      return;
    }
    const flower = new IcosahedronGeometry(0.055, 0);
    flower.scale(1, 1, 0.6);
    parts.push(placed(flower, [x, y, t + ROSE_DEPTH], TRELLIS_BLOOM_COLORS[bloom]!));
    parts.push(placed(new IcosahedronGeometry(0.02, 0), [x, y, t + ROSE_DEPTH + 0.032], TRELLIS_BLOOM_HEART_COLOR));
  });
  return merge(parts, "rose trellis");
}
