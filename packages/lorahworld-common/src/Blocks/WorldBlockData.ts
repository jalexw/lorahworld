// WorldBlockData.ts
//
// The per-world voxel block record that lives in the game state next to the
// terrain record: every block keyed by its lattice cell, plus a chunk =>
// cell-keys index so chunk streaming and persistence can gather a chunk's
// blocks without scanning the world, and the growth progress of every block
// that grows (crops, bee hives — see @/Farming), which doubles as the index
// the farming step walks instead of the whole world. Mutations go through
// the helpers here so the indexes and the revision counter stay consistent.

import type { z as zod } from "zod";
import type { ChunkId } from "@/ChunkCoordinates";
import {
  getBlockContainerCapacity,
  getBlockGrowthStageCount,
  isGrowingBlockType,
} from "./BlockType";
import type { IInventoryItem } from "@/Inventory/IInventoryItem";
import {
  blockCellChunkId,
  blockCellKey,
  createWorldBlockDefinitionSchema,
  type BlockCellKey,
  type BlockCellPosition,
  type WorldBlockDefinition,
} from "./Block";
import { touchBlockChunk } from "./block-chunk-revisions";

// Keys are canonical BlockCellKey / ChunkId strings, but typed as plain
// strings so the zod-inferred game state record (whose keys are strings)
// stays assignable — same convention as IWorldTerrainData.
export interface IWorldBlockData {
  /** Block cell key ("x,y,z") => the block occupying that cell */
  blocks: Record<string, WorldBlockDefinition>;
  /** Chunk id => keys of the blocks whose cells lie in that chunk */
  chunks: Record<string, string[]>;
  /**
   * Cell key => game ticks of growth banked towards the next stage, for
   * every block whose type grows (has `growth_stages`) and only those. Set
   * to 0 whenever such a block is put into its cell or changes stage; the
   * farming step adds to it. Not persisted: a restart costs at most the
   * progress made within each block's current stage.
   */
  growth_progress: Record<string, number>;
  /**
   * Monotonic edit counter, bumped by every mutation. Ground height samplers
   * cache against it: a place followed by a break restores the block count,
   * so counting keys (the way the terrain sampler cache invalidates) would
   * serve stale collision data.
   */
  revision: number;
}

export function createWorldBlockDataSchema(z: typeof zod) {
  return z
    .object({
      blocks: z.record(z.string(), createWorldBlockDefinitionSchema(z)),
      chunks: z.record(z.string(), z.string().array()),
      growth_progress: z.record(z.string(), z.number().nonnegative()),
      revision: z.number().int().nonnegative(),
    })
    .required({
      blocks: true,
      chunks: true,
      growth_progress: true,
      revision: true,
    })
    .strict();
}

export function createEmptyWorldBlockData(): IWorldBlockData {
  return { blocks: {}, chunks: {}, growth_progress: {}, revision: 0 };
}

export function getWorldBlock(
  data: IWorldBlockData,
  position: BlockCellPosition,
): WorldBlockDefinition | undefined {
  return data.blocks[blockCellKey(position[0], position[1], position[2])];
}

/**
 * Put a block into its cell (replacing whatever was there) and index it under
 * its chunk. A growing block starts its current stage afresh.
 */
export function setWorldBlock(
  data: IWorldBlockData,
  block: WorldBlockDefinition,
  chunk_size: number,
): void {
  const [x, y, z] = block.position;
  const key = blockCellKey(x, y, z);
  const chunk_id = blockCellChunkId(x, z, chunk_size);
  const already_present = !!data.blocks[key];
  data.blocks[key] = block;
  if (isGrowingBlockType(block.block_type)) {
    data.growth_progress[key] = 0;
  } else {
    delete data.growth_progress[key];
  }
  if (!already_present) {
    const chunk_keys = data.chunks[chunk_id];
    if (chunk_keys) {
      chunk_keys.push(key);
    } else {
      data.chunks[chunk_id] = [key];
    }
  }
  data.revision += 1;
  touchBlockChunk(data, chunk_id);
}

/** Remove the block in a cell; returns the removed block, if there was one. */
export function removeWorldBlock(
  data: IWorldBlockData,
  position: BlockCellPosition,
  chunk_size: number,
): WorldBlockDefinition | undefined {
  const [x, y, z] = position;
  const key = blockCellKey(x, y, z);
  const removed = data.blocks[key];
  if (!removed) {
    return undefined;
  }
  delete data.blocks[key];
  delete data.growth_progress[key];
  const chunk_id = blockCellChunkId(x, z, chunk_size);
  const chunk_keys = data.chunks[chunk_id];
  if (chunk_keys) {
    const remaining = chunk_keys.filter((chunk_key) => chunk_key !== key);
    if (remaining.length > 0) {
      data.chunks[chunk_id] = remaining;
    } else {
      delete data.chunks[chunk_id];
    }
  }
  data.revision += 1;
  touchBlockChunk(data, chunk_id);
  return removed;
}

/**
 * Move a growing block to another growth stage in place (a crop growing, a
 * hive filling, a harvest starting it over): the block definition in its
 * cell is replaced by one at the new stage and the progress towards the
 * next stage starts from 0. The revision is deliberately left alone — the
 * block's type, and so everything collision reads, is unchanged, and
 * growth ticking over would otherwise rebuild every ground sampler.
 * Returns the new block, or undefined when the cell holds no growing block.
 */
export function setWorldBlockGrowthStage(
  data: IWorldBlockData,
  position: BlockCellPosition,
  growth_stage: number,
): WorldBlockDefinition | undefined {
  const key = blockCellKey(position[0], position[1], position[2]);
  const block = data.blocks[key];
  const stages: number | null = block
    ? getBlockGrowthStageCount(block.block_type)
    : null;
  if (!block || stages === null) {
    return undefined;
  }
  const grown: WorldBlockDefinition = {
    ...block,
    growth_stage: Math.max(0, Math.min(stages - 1, Math.floor(growth_stage))),
  };
  data.blocks[key] = grown;
  data.growth_progress[key] = 0;
  return grown;
}

/**
 * Replace what a container block (a chest) holds, in place: the block
 * definition in its cell is replaced by one carrying the new contents. Like
 * a growth stage, contents never change what collision reads, so the
 * revision is left alone. Returns the new block, or undefined when the cell
 * holds no container or the slot list is not the container's size.
 */
export function setWorldBlockContents(
  data: IWorldBlockData,
  position: BlockCellPosition,
  contents: readonly (IInventoryItem | null)[],
): WorldBlockDefinition | undefined {
  const key = blockCellKey(position[0], position[1], position[2]);
  const block = data.blocks[key];
  const capacity: number | null = block ? getBlockContainerCapacity(block.block_type) : null;
  if (!block || capacity === null || contents.length !== capacity) {
    return undefined;
  }
  const filled: WorldBlockDefinition = {
    ...block,
    contents: contents.map((item) => (item ? { ...item } : null)),
  };
  data.blocks[key] = filled;
  return filled;
}

/** All blocks whose cells lie inside a chunk. */
export function blocksInChunk(
  data: IWorldBlockData,
  chunk_id: ChunkId,
): WorldBlockDefinition[] {
  const keys = data.chunks[chunk_id] ?? [];
  const found: WorldBlockDefinition[] = [];
  for (const key of keys) {
    const block = data.blocks[key as BlockCellKey];
    if (block) {
      found.push(block);
    }
  }
  return found;
}
