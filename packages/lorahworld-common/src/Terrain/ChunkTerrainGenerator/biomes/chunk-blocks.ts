// chunk-blocks.ts
//
// Everything a biome chunk grows and has built on it, as voxel blocks: its
// structures first (they own their clearing), then its trees, boulders,
// ground decorations, the wild bee hives hanging in its trees and the
// birds' nests sitting in their crowns. Both
// biome generators lay their chunks' blocks through here; they differ only
// in the ground (`chunk-ground.ts`) the planners stand things on.

import {
  blockCellKey,
  createWorldBlock,
  type BlockCellKey,
  type WorldBlockDefinition,
} from "@/Blocks/Block";
import { getBlockTypeDefinition } from "@/Blocks/BlockType";
import {
  isCellInAnyStructureClearing,
  isCellKeptBareByStructure,
  isMultiChunkStructure,
  structureBlocksInChunk,
  type IStructurePlan,
} from "@/Structures";
import { planChunkTrees } from "./trees";
import { treeBlocks, type ITreePlan } from "./tree-shapes";
import { planChunkBoulders } from "./boulders";
import { boulderBlocks } from "./boulder-shape";
import { planChunkDecorations } from "./decorations";
import { planStructuresOverlappingChunk } from "./structures";
import { planTreeBeeHive } from "./bee-hives";
import { planTreeBirdNest } from "./bird-nests";
import {
  terracedBiomeChunkGround,
  terracedBiomeStructureGround,
  type IBiomeStructureGround,
  type TBiomeChunkGround,
} from "./chunk-ground";

export interface IBiomeChunkGrounds {
  /** The ground trees, boulders and decorations stand on. */
  ground: TBiomeChunkGround;
  /** The ground as the structure planner sees it. */
  structure_ground: IBiomeStructureGround;
}

const TERRACED_GROUNDS: IBiomeChunkGrounds = {
  ground: terracedBiomeChunkGround,
  structure_ground: terracedBiomeStructureGround,
};

export function generateBiomeChunkBlocks(
  seed: number,
  chunk_x: number,
  chunk_y: number,
  chunk_size: number,
  { ground, structure_ground }: IBiomeChunkGrounds = TERRACED_GROUNDS,
): WorldBlockDefinition[] {
  const blocks: WorldBlockDefinition[] = [];
  const seen = new Set<BlockCellKey>();
  const chunk_ground = ground(seed, chunk_x, chunk_y, chunk_size);
  const isBuried = ({ position: [x, y, z] }: WorldBlockDefinition): boolean =>
    chunk_ground.isCellBuried?.(x, y, z) ?? false;
  // Structures first: they own their clearing, so no tree or decoration
  // is planted through a campfire or a plinth. A castle reaching in from a
  // chunk behind this one lays its share of blocks here too.
  const structures: IStructurePlan[] = planStructuresOverlappingChunk(
    seed,
    chunk_x,
    chunk_y,
    chunk_size,
    structure_ground,
  );
  for (const plan of structures) {
    for (const block of structureBlocksInChunk(plan, chunk_x, chunk_y, chunk_size)) {
      seen.add(blockCellKey(block.position[0], block.position[1], block.position[2]));
      blocks.push(block);
    }
  }
  // Trees next. Where two trees crowd each other, wood wins over the
  // other's leaves so no trunk is left with a gap in it.
  const tree_blocks = new Map<BlockCellKey, WorldBlockDefinition>();
  const planted_trees: ITreePlan[] = [];
  // A castle keeps its whole footprint clear, a village all the ground it
  // builds on — canopies hanging in from outside included
  const castles: IStructurePlan[] = structures.filter(isMultiChunkStructure);
  for (const plan of planChunkTrees(seed, chunk_x, chunk_y, chunk_size, ground)) {
    const tree = treeBlocks(plan);
    if (
      tree.some(
        ({ position: [x, y, z] }) =>
          (y === plan.base_y && isCellInAnyStructureClearing(structures, x, z)) ||
          isCellInAnyStructureClearing(castles, x, z),
      )
    ) {
      continue; // rooted (a trunk, a stem or a root) in a structure's clearing, or reaching into a castle
    }
    planted_trees.push(plan);
    for (const block of tree) {
      const key = blockCellKey(...block.position);
      if (seen.has(key) || isBuried(block)) {
        continue; // a structure block, or wholly sunk in a hillside
      }
      const held = tree_blocks.get(key);
      if (
        !held ||
        (getBlockTypeDefinition(block.block_type).solid &&
          !getBlockTypeDefinition(held.block_type).solid)
      ) {
        tree_blocks.set(key, block);
      }
    }
  }
  for (const [key, block] of tree_blocks) {
    seen.add(key);
    blocks.push(block);
  }
  // Then the boulders, which the planner already keeps clear of the trees;
  // a structure's clearing stays bare of them too.
  for (const plan of planChunkBoulders(seed, chunk_x, chunk_y, chunk_size, ground)) {
    const boulder = boulderBlocks(plan);
    if (
      boulder.some(
        ({ position: [x, y, z] }) =>
          isCellInAnyStructureClearing(structures, x, z) || seen.has(blockCellKey(x, y, z)),
      )
    ) {
      continue;
    }
    for (const block of boulder) {
      if (!isBuried(block)) {
        seen.add(blockCellKey(...block.position));
        blocks.push(block);
      }
    }
  }
  for (const plan of planChunkDecorations(seed, chunk_x, chunk_y, chunk_size, ground)) {
    const [x, y, z] = plan.cell;
    if (structures.some((structure) => isCellKeptBareByStructure(structure, x, z))) {
      continue; // structures keep their clearing bare (a village only its built ground)
    }
    const key = blockCellKey(x, y, z);
    if (seen.has(key)) {
      continue; // never overwrite a tree or boulder block
    }
    seen.add(key);
    blocks.push(createWorldBlock(plan.block_type, plan.cell));
  }
  // Last, the wild bee hives hanging in some trees — in open air, or in
  // place of one of the tree's own leaves, so adding them moved nothing
  // else that was already there.
  const indexByCell = new Map<BlockCellKey, number>(
    blocks.map((block, index) => [blockCellKey(...block.position), index]),
  );
  const blockTypeAt = (x: number, y: number, z: number) =>
    blocks[indexByCell.get(blockCellKey(x, y, z)) ?? -1]?.block_type;
  for (const plan of planted_trees) {
    const hive = planTreeBeeHive(plan, blockTypeAt);
    if (!hive) {
      continue;
    }
    const key = blockCellKey(...hive.position);
    const replaced = indexByCell.get(key);
    if (replaced !== undefined) {
      blocks[replaced] = hive; // the leaf it hangs in place of
    } else {
      indexByCell.set(key, blocks.length);
      blocks.push(hive);
    }
  }
  // And the birds' nests, sitting on a bough of some trees' crowns (or on
  // top of a bare trunk) in open air — after the hives, so a nest took
  // nothing's place either.
  for (const plan of planted_trees) {
    const nest = planTreeBirdNest(plan, blockTypeAt);
    if (!nest || isBuried(nest)) {
      continue;
    }
    const key = blockCellKey(...nest.position);
    if (!indexByCell.has(key)) {
      indexByCell.set(key, blocks.length);
      blocks.push(nest);
    }
  }
  return blocks;
}
