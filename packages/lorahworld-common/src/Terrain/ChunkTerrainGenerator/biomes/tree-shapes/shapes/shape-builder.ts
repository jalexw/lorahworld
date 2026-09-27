// shape-builder.ts
//
// What every tree form provides: a pure builder that draws the tree onto a
// relative sketchpad, and the furthest the form can reach from its trunk
// (so the planner keeps the trunk that far from the chunk's edges).

import type { TSeededRandom } from "../../../seeded-random";
import type { ITreeBuilder } from "../tree-builder";
import type { TreeShape } from "../TreeShape";

export interface ITreeShapeBuilder<Shape extends TreeShape> {
  /**
   * Draws the tree. `top` is the dy of the trunk's highest block (trunk
   * height - 1); `random` is the tree's own seeded stream.
   */
  build(
    builder: ITreeBuilder,
    shape: Shape,
    top: number,
    random: TSeededRandom,
  ): void;
  /** The furthest (Chebyshev, in cells) any block of the form reaches from the trunk. */
  reach(shape: Shape): number;
}
