// spreading.ts
//
// The big trees — great oaks, great cherries, jungle giants: a tall trunk
// (one column, or a massive 2×2 one), perhaps flaring into buttress roots
// at its foot, under a crown that spreads far past the trunk — a central
// ball of leaves with satellite clusters bulging out of it round the
// compass at different heights, so the canopy is broad, deep and lumpy
// rather than a box. The crown's size, how many clusters, where they bulge
// and how big each one is are all rolled per tree.

import { integerInRange } from "../../../seeded-random";
import type { ISpreadingTreeShape } from "../TreeShape";
import {
  drawLeafBlob,
  drawRoots,
  drawThickTrunk,
  spreadCompassDirections,
} from "../tree-parts";
import type { ITreeShapeBuilder } from "./shape-builder";

export const SPREADING_TREE_SHAPE: ITreeShapeBuilder<ISpreadingTreeShape> = {
  build(builder, shape, top, random) {
    drawThickTrunk(builder, shape.trunk_width, 0, top);
    if (shape.roots) {
      drawRoots(builder, random, shape.trunk_width, integerInRange(shape.roots, random()));
    }
    const crown = integerInRange(shape.crown_radius, random());
    drawLeafBlob(
      builder,
      random,
      [0, top + 1, 0],
      crown,
      Math.max(1, crown - 1),
      shape.ragged,
    );
    const clusters = integerInRange(shape.clusters, random());
    for (const [ox, oz] of spreadCompassDirections(random, clusters)) {
      const distance = integerInRange(shape.cluster_distance, random());
      const dy = top - Math.floor(random() * (shape.cluster_zone + 1));
      const radius = integerInRange(shape.cluster_radius, random());
      drawLeafBlob(
        builder,
        random,
        [ox * distance, dy, oz * distance],
        radius,
        1,
        shape.ragged,
      );
    }
  },
  reach: (shape) =>
    Math.max(
      shape.crown_radius[1],
      shape.cluster_distance[1] + shape.cluster_radius[1],
      shape.roots ? shape.trunk_width : shape.trunk_width - 1,
    ),
};
