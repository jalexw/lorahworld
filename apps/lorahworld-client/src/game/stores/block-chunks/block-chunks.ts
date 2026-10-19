// block-chunks.ts
//
// The client's voxel blocks, held chunk by chunk: an immutable map of chunk
// id → that chunk's cells (cell key → block), each chunk's record itself
// immutable. Streaming adds and evicts whole chunks and an edit changes one
// cell, so a change copies the chunk map (one entry per loaded chunk) and
// the chunks it touched — never every loaded block, which a single flat
// record had to on every payload, edit and eviction (36k blocks at render
// distance 14). Anything derived from the blocks can be worked out per
// chunk and kept while that chunk's record is the same object
// (`per-chunk-cache.ts`). Pure.

import {
  blockCellChunkId,
  blockCellKey,
  type BlockCellKey,
  type WorldBlockDefinition,
} from "@lorahworld/common/Blocks";
import { DefaultChunkSize } from "@lorahworld/common/LorahworldServerConfig";

/** One chunk's blocks by cell key. Never mutated once in a {@link TBlockChunks}. */
export type TBlockChunk = ReadonlyMap<BlockCellKey, WorldBlockDefinition>;

/** Every loaded chunk's blocks by chunk id ("(x,y)", as `blockCellChunkId`). */
export type TBlockChunks = ReadonlyMap<string, TBlockChunk>;

export const EMPTY_BLOCK_CHUNKS: TBlockChunks = new Map();

/** The chunk a block cell lies in (chunk y is world z). */
export function blockChunkIdOfCell(x: number, z: number): string {
  return blockCellChunkId(x, z, DefaultChunkSize);
}

/** The block in a cell, if any. */
export function blockAtCell(
  chunks: TBlockChunks,
  x: number,
  y: number,
  z: number,
): WorldBlockDefinition | undefined {
  return chunks.get(blockChunkIdOfCell(x, z))?.get(blockCellKey(x, y, z));
}

/** Every block, chunk by chunk. */
export function* blocksOf(chunks: TBlockChunks): Generator<WorldBlockDefinition> {
  for (const chunk of chunks.values()) {
    yield* chunk.values();
  }
}

/** How many blocks are held. */
export function countBlocks(chunks: TBlockChunks): number {
  let count = 0;
  for (const chunk of chunks.values()) {
    count += chunk.size;
  }
  return count;
}

/** Every block as one cell-keyed record — for tests and debugging, never per frame. */
export function blockRecordOf(
  chunks: TBlockChunks,
): Record<BlockCellKey, WorldBlockDefinition> {
  const record: Record<BlockCellKey, WorldBlockDefinition> = {};
  for (const chunk of chunks.values()) {
    for (const [key, block] of chunk) {
      record[key] = block;
    }
  }
  return record;
}

/** The chunk coordinates of a chunk id "(x,y)". */
export function parseBlockChunkId(chunk_id: string): [number, number] {
  const comma: number = chunk_id.indexOf(",");
  return [Number(chunk_id.slice(1, comma)), Number(chunk_id.slice(comma + 1, -1))];
}
