// layered.ts
//
// The classic tree: a trunk column and a fixed stack of square canopy
// layers around its top. No randomness — the shape every tree had before
// the procedural forms, kept exactly so the classic variants still read as
// the oaks, pines, acacias, jungle trees and cherries players know.

import type { ILayeredTreeShape } from "../TreeShape";
import { drawTrunk } from "../tree-parts";
import type { ITreeShapeBuilder } from "./shape-builder";

export const LAYERED_TREE_SHAPE: ITreeShapeBuilder<ILayeredTreeShape> = {
  build(builder, shape, top) {
    drawTrunk(builder, 0, 0, 0, top);
    for (const { dy, radius } of shape.canopy) {
      for (let dx = -radius; dx <= radius; dx++) {
        for (let dz = -radius; dz <= radius; dz++) {
          builder.leaf(dx, top + dy, dz);
        }
      }
    }
  },
  reach: (shape) => Math.max(0, ...shape.canopy.map((layer) => layer.radius)),
};
