// forked.ts
//
// A tree that splits at the ground into several stems: the main trunk and
// one or two shorter ones rising from the cells beside it, each wearing its
// own crown — flat two-tier discs for a savanna acacia (crowns stacked at
// different heights, the classic spreading silhouette), small balls for a
// clump of birches, or nothing at all for a dead forest's gnarled snag. How
// many stems, where they stand, how much shorter each is and how wide every
// crown spreads are rolled per tree.

import { integerInRange, type TSeededRandom } from "../../../seeded-random";
import type { IForkedTreeShape } from "../TreeShape";
import type { ITreeBuilder } from "../tree-builder";
import {
  COMPASS_DIRECTIONS,
  drawLeafBlob,
  drawLeafDisc,
  drawRoots,
  drawTrunk,
  shuffled,
} from "../tree-parts";
import type { ITreeShapeBuilder } from "./shape-builder";

/** The lowest a stem's top may sit, so every crown clears head height. */
const LOWEST_STEM_TOP_DY = 2;

function drawCrown(
  builder: ITreeBuilder,
  random: TSeededRandom,
  shape: IForkedTreeShape,
  x: number,
  top: number,
  z: number,
): void {
  if (shape.crown === "none") {
    return;
  }
  const radius = integerInRange(shape.crown_radius, random());
  if (shape.crown === "disc") {
    drawLeafDisc(builder, random, x, top + 1, z, radius, shape.ragged);
    drawLeafDisc(builder, random, x, top + 2, z, radius - 1, shape.ragged);
  } else {
    drawLeafBlob(builder, random, [x, top + 1, z], radius, 1, shape.ragged);
  }
}

export const FORKED_TREE_SHAPE: ITreeShapeBuilder<IForkedTreeShape> = {
  build(builder, shape, top, random) {
    drawTrunk(builder, 0, 0, 0, top);
    if (shape.roots) {
      drawRoots(builder, random, 1, integerInRange(shape.roots, random()));
    }
    drawCrown(builder, random, shape, 0, top, 0);
    const stems = integerInRange(shape.stems, random());
    for (const [ox, oz] of shuffled(random, COMPASS_DIRECTIONS).slice(0, stems)) {
      const stem_top = Math.max(
        LOWEST_STEM_TOP_DY,
        top - integerInRange(shape.stem_drop, random()),
      );
      drawTrunk(builder, ox, oz, 0, stem_top);
      drawCrown(builder, random, shape, ox, stem_top, oz);
    }
  },
  reach: (shape) => 1 + (shape.crown === "none" ? 0 : shape.crown_radius[1]),
};
