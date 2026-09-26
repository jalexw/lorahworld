// conifer.ts
//
// A tall spruce: a spire of tiers down a long trunk, a leaf tip on top,
// narrow at the crown and widening towards the ground every `tier_growth`
// tiers, the tiers alternating wide and narrow so the silhouette steps in
// and out like a real conifer's boughs. Which tier starts wide, how much
// bare trunk shows beneath and which edge twigs are missing are rolled per
// tree.

import { integerInRange } from "../../../seeded-random";
import type { IConiferTreeShape } from "../TreeShape";
import { drawLeafDisc, drawTrunk } from "../tree-parts";
import type { ITreeShapeBuilder } from "./shape-builder";

export const CONIFER_TREE_SHAPE: ITreeShapeBuilder<IConiferTreeShape> = {
  build(builder, shape, top, random) {
    drawTrunk(builder, 0, 0, 0, top);
    builder.leaf(0, top + 1, 0);
    if (random() < 0.5) {
      builder.leaf(0, top + 2, 0);
    }
    const bare = Math.max(1, integerInRange(shape.bare_trunk, random()));
    const phase = random() < 0.5 ? 0 : 1;
    for (let dy = top; dy >= bare; dy--) {
      const tier = top - dy;
      const full = Math.min(
        shape.max_radius,
        1 + Math.floor(tier / shape.tier_growth),
      );
      const radius = (tier + phase) % 2 === 0 ? full : full - 1;
      drawLeafDisc(builder, random, 0, dy, 0, radius, shape.ragged);
    }
  },
  reach: (shape) => Math.max(1, shape.max_radius),
};
