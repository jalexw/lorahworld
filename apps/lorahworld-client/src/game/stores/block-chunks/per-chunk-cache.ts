// per-chunk-cache.ts
//
// Something worked out from each chunk's blocks once per chunk record and
// kept while that record is the same object: a streaming payload or an
// eviction then costs the chunks that came and went, not every loaded
// block. Chunk records are immutable (`block-chunks.ts`), so their identity
// is the cache key and a dropped chunk's entry goes with it.

import type { WorldBlockDefinition } from "@lorahworld/common/Blocks";
import type { TBlockChunk, TBlockChunks } from "./block-chunks";

export type TPerChunkDerivation<T> = (chunks: TBlockChunks) => T[];

/** The derivation for every loaded chunk, chunk map order; `derive` runs once per chunk record. */
export function createPerChunkDerivation<T>(
  derive: (chunk: TBlockChunk, chunk_id: string) => T,
): TPerChunkDerivation<T> {
  const cache = new WeakMap<TBlockChunk, T>();
  return (chunks) => {
    const derived: T[] = [];
    for (const [chunk_id, chunk] of chunks) {
      let value: T | undefined = cache.get(chunk);
      if (value === undefined) {
        value = derive(chunk, chunk_id);
        cache.set(chunk, value);
      }
      derived.push(value);
    }
    return derived;
  };
}

/**
 * The loaded blocks that pass `keep` (the campfires, the rift cells…),
 * filtered once per chunk record: a payload costs its own chunks, and the
 * flattened list is a walk over the few kept blocks.
 */
export function createPerChunkBlockFilter(
  keep: (block: WorldBlockDefinition) => boolean,
): (chunks: TBlockChunks) => WorldBlockDefinition[] {
  const perChunk = createPerChunkDerivation((chunk): readonly WorldBlockDefinition[] => {
    const kept: WorldBlockDefinition[] = [];
    for (const block of chunk.values()) {
      if (keep(block)) {
        kept.push(block);
      }
    }
    return kept;
  });
  return (chunks) => perChunk(chunks).flat();
}
