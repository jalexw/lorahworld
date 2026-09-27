// tree-blocks.ts
//
// Turns a planned tree into its voxel blocks: looks up the kind's variant,
// draws its shape (seeded by the plan, so a chunk's trees come out the same
// every time it is generated) and places the drawn cells in the world with
// the kind's trunk and canopy blocks.

import {
  createWorldBlock,
  type WorldBlockDefinition,
} from "@/Blocks/Block";
import { createSeededRandom } from "../../seeded-random";
import type { ITreeVariant, TreeForm, TreeShape } from "./TreeShape";
import type { TreeKind } from "./TreeKind";
import { getTreeKindDefinition, getTreeVariant } from "./registry";
import { createTreeBuilder, type ITreeCell } from "./tree-builder";
import type { ITreeShapeBuilder } from "./shapes/shape-builder";
import { LAYERED_TREE_SHAPE } from "./shapes/layered";
import { ROUND_TREE_SHAPE } from "./shapes/round";
import { SPREADING_TREE_SHAPE } from "./shapes/spreading";
import { CONIFER_TREE_SHAPE } from "./shapes/conifer";
import { FORKED_TREE_SHAPE } from "./shapes/forked";
import { SAGUARO_TREE_SHAPE } from "./shapes/saguaro";

/**
 * Trunks stay at least this many cells from every chunk edge — further for
 * a variant that reaches further (see {@link treeVariantReach}) — so no tree
 * ever crosses into a neighbouring chunk and chunk generation stays
 * independent.
 */
export const TREE_CHUNK_EDGE_MARGIN = 2 as const satisfies number;

/**
 * The furthest any variant may reach from its trunk. A trunk that reaches
 * this far keeps this far from the chunk edges, so on the default 10-cell
 * chunk it still has four cells of room to stand in.
 */
export const TREE_MAX_REACH = 3 as const satisfies number;

const TREE_SHAPE_BUILDERS: {
  readonly [F in TreeForm]: ITreeShapeBuilder<Extract<TreeShape, { form: F }>>;
} = {
  layered: LAYERED_TREE_SHAPE,
  round: ROUND_TREE_SHAPE,
  spreading: SPREADING_TREE_SHAPE,
  conifer: CONIFER_TREE_SHAPE,
  forked: FORKED_TREE_SHAPE,
  saguaro: SAGUARO_TREE_SHAPE,
};

function shapeBuilder(shape: TreeShape): ITreeShapeBuilder<TreeShape> {
  return TREE_SHAPE_BUILDERS[shape.form] as ITreeShapeBuilder<TreeShape>;
}

/** How far (Chebyshev, in cells) a shape's form lets its blocks reach from the trunk. */
export function treeShapeReach(shape: TreeShape): number {
  return shapeBuilder(shape).reach(shape);
}

/**
 * How far (Chebyshev, in cells) a variant's blocks can reach from its
 * trunk — never beyond {@link TREE_MAX_REACH}, which the builder enforces.
 */
export function treeVariantReach(variant: ITreeVariant): number {
  return Math.min(TREE_MAX_REACH, treeShapeReach(variant.shape));
}

/** How far a variant's trunk keeps from the chunk edges. */
export function treeVariantEdgeMargin(variant: ITreeVariant): number {
  return Math.max(TREE_CHUNK_EDGE_MARGIN, treeVariantReach(variant));
}

export interface ITreePlan {
  kind: TreeKind;
  /** Which of the kind's variants grows here (an `ITreeVariant.id`). */
  variant: string;
  /** Trunk cell footprint (local-to-world already applied) */
  trunk_x: number;
  trunk_z: number;
  /** Lattice y of the lowest trunk block (the terrain surface level) */
  base_y: number;
  /** Trunk height in blocks */
  trunk_height: number;
  /** Seeds the tree's own random stream: its limbs, crown and tiers. */
  seed: number;
}

/**
 * The cells of one tree relative to its trunk base, each marked trunk or
 * canopy: wood wins over leaves, no cell is drawn twice, nothing reaches
 * beyond the variant's reach and no leaf rests on the ground.
 */
export function treeCells(plan: ITreePlan): ITreeCell[] {
  const variant = getTreeVariant(plan.kind, plan.variant);
  const builder = createTreeBuilder(treeVariantReach(variant));
  shapeBuilder(variant.shape).build(
    builder,
    variant.shape,
    plan.trunk_height - 1,
    createSeededRandom(plan.seed),
  );
  return builder.cells();
}

/** The voxel blocks of one tree, in the world. */
export function treeBlocks(plan: ITreePlan): WorldBlockDefinition[] {
  const { trunk_block, canopy_block } = getTreeKindDefinition(plan.kind);
  const blocks: WorldBlockDefinition[] = [];
  for (const { dx, dy, dz, part } of treeCells(plan)) {
    const block_type = part === "trunk" ? trunk_block : canopy_block;
    if (block_type) {
      blocks.push(
        createWorldBlock(block_type, [
          plan.trunk_x + dx,
          plan.base_y + dy,
          plan.trunk_z + dz,
        ]),
      );
    }
  }
  return blocks;
}
