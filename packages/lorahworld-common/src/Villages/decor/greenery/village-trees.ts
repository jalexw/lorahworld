// village-trees.ts
//
// The trees a village plants: the wild trees' own kinds and variants (see
// the biome generators' `tree-shapes`), each at a trunk height the village
// chooses — a street tree is grown tall enough to walk under. A tree is
// laid whole or not at all, all of it resting on its trunk's cell so its
// crown never shears on a slope; buttress roots, which would hang over a
// dip, are left off. No part of one lies on or over a lot.

import { integerInRange, pickWeighted } from "@/Terrain/ChunkTerrainGenerator/seeded-random";
import {
  getTreeKindDefinition,
  getTreeVariant,
  treeCells,
  treeVariantReach,
  type TreeKind,
} from "@/Terrain/ChunkTerrainGenerator/biomes/tree-shapes";
import type { TVillageRange } from "../../VillageSpec";
import type { IVillageDecorBlock, IVillageDecorContext } from "../VillageDecor";
import { villageLotGround } from "../village-lot-ground";

/** A tree a village plants, and how often. */
export interface IVillageTreeWeight {
  readonly kind: TreeKind;
  /** One of the kind's variants (an `ITreeVariant.id`). */
  readonly variant: string;
  /** Its trunk's height, in blocks. */
  readonly height: TVillageRange;
  readonly weight: number;
}

/** Plant one of these trees with its trunk in a cell; false (and nothing planted) where it does not fit. */
export function plantVillageTree(
  { plan, random, isFree, putAll }: IVillageDecorContext,
  trees: readonly IVillageTreeWeight[],
  x: number,
  z: number,
): boolean {
  // Rolled whether it fits or not, so what stands here never re-rolls the next
  const { kind, variant, height } = pickWeighted(trees, random());
  const trunk_height = integerInRange(height, random());
  const seed = Math.floor(random() * 0x1_0000_0000);
  if (!isFree(x, z) || !villageLotGround(plan).isClear(x, z, treeVariantReach(getTreeVariant(kind, variant)))) {
    return false;
  }
  const { trunk_block, canopy_block } = getTreeKindDefinition(kind);
  const cells = treeCells({ kind, variant, trunk_x: 0, trunk_z: 0, base_y: 0, trunk_height, seed });
  // Wood on the ground beside the trunk is a root; a saguaro's arm starts above it
  const feet = new Set(cells.filter(({ dx, dy, dz }) => dy === 0 && (dx !== 0 || dz !== 0)).map(({ dx, dz }) => `${dx},${dz}`));
  const blocks: IVillageDecorBlock[] = [];
  for (const { dx, dy, dz, part } of cells) {
    const is_root = part === "trunk" && dy <= 1 && feet.has(`${dx},${dz}`);
    const block_type = part === "trunk" ? trunk_block : canopy_block;
    if (block_type && !is_root) {
      blocks.push({ block_type, x: x + dx, z: z + dz, dy, rest_x: x, rest_z: z });
    }
  }
  return putAll(blocks);
}
