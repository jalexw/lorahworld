// WorldBlockData.ts
//
// The per-world voxel block record that lives in the game state next to the
// terrain record: every block keyed by its lattice cell, plus a chunk =>
// cell-keys index so chunk streaming and persistence can gather a chunk's
// blocks without scanning the world. Mutations go through the helpers here
// so the chunk index and the revision counter stay consistent.

import type { z as zod } from "zod";
import type { ChunkId } from "@/ChunkCoordinates";
import {
  blockCellChunkId,
  blockCellKey,
  createWorldBlockDefinitionSchema,
  type BlockCellKey,
  type BlockCellPosition,
  type WorldBlockDefinition,
} from "./Block";

// Keys are canonical BlockCellKey / ChunkId strings, but typed as plain
// strings so the zod-inferred game state record (whose keys are strings)
// stays assignable — same convention as IWorldTerrainData.
export interface IWorldBlockData {
  /** Block cell key ("x,y,z") => the block occupying that cell */
  blocks: Record<string, WorldBlockDefinition>;
  /** Chunk id => keys of the blocks whose cells lie in that chunk */
  chunks: Record<string, string[]>;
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
      revision: z.number().int().nonnegative(),
    })
    .required({
      blocks: true,
      chunks: true,
      revision: true,
    })
    .strict();
}

export function createEmptyWorldBlockData(): IWorldBlockData {
  return { blocks: {}, chunks: {}, revision: 0 };
}

export function getWorldBlock(
  data: IWorldBlockData,
  position: BlockCellPosition,
): WorldBlockDefinition | undefined {
  return data.blocks[blockCellKey(position[0], position[1], position[2])];
}

/**
 * Put a block into its cell (replacing whatever was there) and index it under
 * its chunk.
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
  if (!already_present) {
    const chunk_keys = data.chunks[chunk_id];
    if (chunk_keys) {
      chunk_keys.push(key);
    } else {
      data.chunks[chunk_id] = [key];
    }
  }
  data.revision += 1;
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
  return removed;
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
