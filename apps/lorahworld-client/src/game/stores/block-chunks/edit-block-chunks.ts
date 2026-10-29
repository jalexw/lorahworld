// edit-block-chunks.ts
//
// Immutable edits of a chunk-partitioned block record (`block-chunks.ts`):
// each returns the same map when nothing changed (so subscribers are not
// woken for nothing) and otherwise a new chunk map sharing every chunk it
// did not touch. Pure.

import {
  blockCellKey,
  type BlockCellKey,
  type BlockCellPosition,
  type WorldBlockDefinition,
} from "@lorahworld/common/Blocks";
import {
  blockChunkIdOfCell,
  parseBlockChunkId,
  type TBlockChunk,
  type TBlockChunks,
} from "./block-chunks";

type TCellEdit = readonly [BlockCellPosition, WorldBlockDefinition | null];

/**
 * Apply cell edits — a block to put in a cell, or null to empty it — copying
 * only the chunks they land in. Chunks left empty are dropped.
 */
export function withCellEdits(
  chunks: TBlockChunks,
  edits: Iterable<TCellEdit>,
): TBlockChunks {
  const touched = new Map<string, Map<BlockCellKey, WorldBlockDefinition>>();
  for (const [[x, y, z], block] of edits) {
    const chunk_id: string = blockChunkIdOfCell(x, z);
    const key: BlockCellKey = blockCellKey(x, y, z);
    let chunk = touched.get(chunk_id);
    if (!chunk) {
      const before: TBlockChunk | undefined = chunks.get(chunk_id);
      if (block === null && !before?.has(key)) {
        continue;
      }
      chunk = new Map(before);
      touched.set(chunk_id, chunk);
    }
    if (block === null) {
      chunk.delete(key);
    } else {
      chunk.set(key, block);
    }
  }
  if (touched.size === 0) {
    return chunks;
  }
  const next = new Map(chunks);
  for (const [chunk_id, chunk] of touched) {
    if (chunk.size === 0) {
      next.delete(chunk_id);
    } else {
      next.set(chunk_id, chunk);
    }
  }
  return next;
}

/** Put blocks in their cells, except the cells `skip` names. */
export function withBlocksSaved(
  chunks: TBlockChunks,
  blocks: readonly WorldBlockDefinition[],
  skip: (key: BlockCellKey) => boolean = () => false,
): TBlockChunks {
  const edits: TCellEdit[] = [];
  for (const block of blocks) {
    const [x, y, z] = block.position;
    if (!skip(blockCellKey(x, y, z))) {
      edits.push([block.position, block]);
    }
  }
  return edits.length === 0 ? chunks : withCellEdits(chunks, edits);
}

/** A chunk record holding exactly these blocks (fixtures, tools). */
export function blockChunksOf(blocks: readonly WorldBlockDefinition[]): TBlockChunks {
  return withBlocksSaved(new Map(), blocks);
}

/**
 * Drop every chunk further than `keep_radius_chunks` (Chebyshev) from the
 * centre chunk, keeping the cells `keep` names in them (edits in flight).
 */
export function withChunksOutsideRadiusEvicted(
  chunks: TBlockChunks,
  center_chunk_x: number,
  center_chunk_y: number,
  keep_radius_chunks: number,
  keep: (key: BlockCellKey) => boolean = () => false,
): TBlockChunks {
  let next: Map<string, TBlockChunk> | null = null;
  for (const [chunk_id, chunk] of chunks) {
    const [x, y] = parseBlockChunkId(chunk_id);
    if (Math.max(Math.abs(x - center_chunk_x), Math.abs(y - center_chunk_y)) <= keep_radius_chunks) {
      continue;
    }
    next ??= new Map(chunks);
    const kept = new Map<BlockCellKey, WorldBlockDefinition>();
    for (const [key, block] of chunk) {
      if (keep(key)) {
        kept.set(key, block);
      }
    }
    if (kept.size === 0) {
      next.delete(chunk_id);
    } else if (kept.size < chunk.size) {
      next.set(chunk_id, kept);
    }
  }
  return next ?? chunks;
}

/**
 * Give the named chunks new records holding the same blocks, so whatever
 * is derived per chunk record (the instance groups, the ground lift drawn
 * into them) is worked out afresh — for chunks whose terrain changed under
 * their blocks. Chunks not held are skipped.
 */
export function withChunksRefreshed(chunks: TBlockChunks, chunk_ids: Iterable<string>): TBlockChunks {
  let next: Map<string, TBlockChunk> | null = null;
  for (const chunk_id of chunk_ids) {
    const chunk = chunks.get(chunk_id);
    if (chunk) {
      next ??= new Map(chunks);
      next.set(chunk_id, new Map(chunk));
    }
  }
  return next ?? chunks;
}
