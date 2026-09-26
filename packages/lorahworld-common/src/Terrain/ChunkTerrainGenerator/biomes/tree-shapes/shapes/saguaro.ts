// saguaro.ts
//
// A desert saguaro: a cactus column with arms that turn out one cell from
// its first segment and then climb, never as tall as the column itself.
// How many arms, on which sides and how high each climbs are rolled per
// cactus. The elbows sit one segment up: the one-block gap beneath an arm
// is too low to walk through, so its collision matches what you see.

import { integerInRange } from "../../../seeded-random";
import type { ISaguaroTreeShape } from "../TreeShape";
import { CARDINAL_DIRECTIONS, drawTrunk, shuffled } from "../tree-parts";
import type { ITreeShapeBuilder } from "./shape-builder";

/** The segment the arms turn out from. */
const ELBOW_DY = 1;

export const SAGUARO_TREE_SHAPE: ITreeShapeBuilder<ISaguaroTreeShape> = {
  build(builder, shape, top, random) {
    drawTrunk(builder, 0, 0, 0, top);
    const arms = integerInRange(shape.arms, random());
    const tallest_arm_top = Math.max(ELBOW_DY, top - 1);
    for (const [ox, oz] of shuffled(random, CARDINAL_DIRECTIONS).slice(0, arms)) {
      const arm_top = integerInRange([ELBOW_DY, tallest_arm_top], random());
      drawTrunk(builder, ox, oz, ELBOW_DY, arm_top);
    }
  },
  reach: () => 1,
};
