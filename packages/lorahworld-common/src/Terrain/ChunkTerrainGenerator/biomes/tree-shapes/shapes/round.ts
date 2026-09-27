// round.ts
//
// A trunk running up into a rounded crown: a ball of leaves for a bushy
// oak, a tall narrow egg for a birch. The crown's size is rolled per tree
// and its rim is ragged, so neighbouring trees never match.

import { integerInRange } from "../../../seeded-random";
import type { IRoundTreeShape } from "../TreeShape";
import { drawLeafBlob, drawTrunk } from "../tree-parts";
import type { ITreeShapeBuilder } from "./shape-builder";

export const ROUND_TREE_SHAPE: ITreeShapeBuilder<IRoundTreeShape> = {
  build(builder, shape, top, random) {
    drawTrunk(builder, 0, 0, 0, top);
    const radius = integerInRange(shape.crown_radius, random());
    const depth = integerInRange(shape.crown_depth, random());
    drawLeafBlob(
      builder,
      random,
      [0, top + shape.crown_center, 0],
      radius,
      depth,
      shape.ragged,
    );
  },
  reach: (shape) => shape.crown_radius[1],
};
