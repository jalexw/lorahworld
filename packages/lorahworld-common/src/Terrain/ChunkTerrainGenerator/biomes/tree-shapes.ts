// tree-shapes.ts
//
// The kinds of tree the biome generator grows, as data: a trunk block (each
// kind has its own log, with its own bark and end-grain textures on the
// client), a canopy block, a trunk height range and a stack of square
// canopy layers relative to the trunk top. `treeBlocks` turns a planned tree into its
// voxel blocks; the shape registry is what a biome's tree roll names.

import {
  blockCellKey,
  createWorldBlock,
  type BlockCellKey,
  type BlockCellPosition,
  type WorldBlockDefinition,
} from "@/Blocks/Block";
import type { BlockType } from "@/Blocks/BlockType";

export const TREE_KINDS = [
  "oak",
  "pine",
  "acacia",
  "jungle",
  "cherry",
  "dead",
  "cactus",
] as const satisfies readonly string[];

export type TreeKind = (typeof TREE_KINDS)[number];

/** One square layer of canopy: `dy` above the trunk top, `radius` cells to each side. */
export interface ICanopyLayer {
  readonly dy: number;
  readonly radius: number;
}

export interface ITreeKindDefinition {
  readonly kind: TreeKind;
  readonly display_name: string;
  readonly trunk_block: BlockType;
  /** What the canopy layers are made of; null for a bare column (cactus). */
  readonly canopy_block: BlockType | null;
  /** Inclusive trunk height range in blocks. */
  readonly trunk_height: readonly [min: number, max: number];
  readonly canopy: readonly ICanopyLayer[];
}

/**
 * Trunks stay this many cells from every chunk edge, so no canopy layer
 * (radius at most this) ever crosses into a neighbouring chunk — chunk
 * generation stays independent.
 */
export const TREE_CHUNK_EDGE_MARGIN = 2 as const satisfies number;

export const TREE_KIND_DEFINITIONS: Record<TreeKind, ITreeKindDefinition> = {
  // The temperate tree: a short trunk under two 3x3 canopy layers and a cap.
  oak: {
    kind: "oak",
    display_name: "Oak",
    trunk_block: "WOOD_LOG",
    canopy_block: "LEAVES",
    trunk_height: [3, 4],
    canopy: [
      { dy: 0, radius: 1 },
      { dy: 1, radius: 1 },
      { dy: 2, radius: 0 },
    ],
  },
  // The taiga conifer: a tall trunk wearing tiers of foliage that narrow
  // towards a single leaf at the tip.
  pine: {
    kind: "pine",
    display_name: "Pine",
    trunk_block: "PINE_LOG",
    canopy_block: "PINE_LEAVES",
    trunk_height: [5, 6],
    canopy: [
      { dy: -3, radius: 2 },
      { dy: -2, radius: 1 },
      { dy: -1, radius: 2 },
      { dy: 0, radius: 1 },
      { dy: 1, radius: 0 },
    ],
  },
  // The savanna tree: a bare trunk under a flat, wide crown.
  acacia: {
    kind: "acacia",
    display_name: "Acacia",
    trunk_block: "ACACIA_LOG",
    canopy_block: "ACACIA_LEAVES",
    trunk_height: [4, 5],
    canopy: [
      { dy: 0, radius: 2 },
      { dy: 1, radius: 1 },
    ],
  },
  // The jungle giant: the tallest trunk under a deep, broad canopy.
  jungle: {
    kind: "jungle",
    display_name: "Jungle tree",
    trunk_block: "JUNGLE_LOG",
    canopy_block: "JUNGLE_LEAVES",
    trunk_height: [5, 7],
    canopy: [
      { dy: -1, radius: 2 },
      { dy: 0, radius: 2 },
      { dy: 1, radius: 1 },
      { dy: 2, radius: 0 },
    ],
  },
  // The cherry: a short trunk under a broad, rounded cloud of blossom.
  cherry: {
    kind: "cherry",
    display_name: "Cherry",
    trunk_block: "CHERRY_LOG",
    canopy_block: "CHERRY_LEAVES",
    trunk_height: [3, 4],
    canopy: [
      { dy: -1, radius: 2 },
      { dy: 0, radius: 2 },
      { dy: 1, radius: 1 },
    ],
  },
  // A dead tree: a tall, leafless grey trunk in the dead forest.
  dead: {
    kind: "dead",
    display_name: "Dead tree",
    trunk_block: "DEAD_LOG",
    canopy_block: null,
    trunk_height: [4, 6],
    canopy: [],
  },
  // Not a tree at all: a column of cactus segments in the desert.
  cactus: {
    kind: "cactus",
    display_name: "Cactus",
    trunk_block: "CACTUS",
    canopy_block: null,
    trunk_height: [1, 3],
    canopy: [],
  },
};

export function getTreeKindDefinition(kind: TreeKind): ITreeKindDefinition {
  return TREE_KIND_DEFINITIONS[kind];
}

export interface ITreePlan {
  kind: TreeKind;
  /** Trunk cell footprint (local-to-world already applied) */
  trunk_x: number;
  trunk_z: number;
  /** Lattice y of the lowest trunk block (the terrain surface level) */
  base_y: number;
  /** Trunk height in blocks */
  trunk_height: number;
}

/**
 * The voxel blocks of one tree: the trunk column first, then each canopy
 * layer as a square around the trunk top. A cell is only ever filled once,
 * so canopies never overwrite the trunk.
 */
export function treeBlocks(plan: ITreePlan): WorldBlockDefinition[] {
  const definition = getTreeKindDefinition(plan.kind);
  const blocks = new Map<BlockCellKey, WorldBlockDefinition>();
  const put = (block_type: BlockType, cell: BlockCellPosition): void => {
    const key = blockCellKey(cell[0], cell[1], cell[2]);
    if (!blocks.has(key)) {
      blocks.set(key, createWorldBlock(block_type, cell));
    }
  };

  const { trunk_x, trunk_z, base_y, trunk_height } = plan;
  const top_y = base_y + trunk_height - 1;
  for (let y = base_y; y <= top_y; y++) {
    put(definition.trunk_block, [trunk_x, y, trunk_z]);
  }
  if (definition.canopy_block) {
    for (const { dy, radius } of definition.canopy) {
      for (let dx = -radius; dx <= radius; dx++) {
        for (let dz = -radius; dz <= radius; dz++) {
          put(definition.canopy_block, [trunk_x + dx, top_y + dy, trunk_z + dz]);
        }
      }
    }
  }
  return [...blocks.values()];
}
