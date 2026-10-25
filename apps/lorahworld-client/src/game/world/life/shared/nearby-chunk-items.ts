// nearby-chunk-items.ts
//
// What an effect wants from the loaded blocks (the flowers, the canopy
// undersides), worked out once per chunk record — so a streamed chunk
// costs itself and nothing else (see `stores/block-chunks/`) — and handed
// back only for the chunks near a point: a selection walks one entry per
// loaded chunk and the items of the few chunks in range, never every
// matching block in the world.

import { DefaultChunkSize } from "@lorahworld/common/LorahworldServerConfig";
import {
  createPerChunkDerivation,
  parseBlockChunkId,
  type TBlockChunk,
  type TBlockChunks,
} from "@/stores/block-chunks";

/** One chunk's items and where the chunk lies (its min corner, world units). */
export interface IChunkItems<T> {
  readonly min_x: number;
  readonly min_z: number;
  readonly items: readonly T[];
}

/** Every item of the chunks with some point within `radius` of (x, z) on the ground plane. */
export type TNearbyChunkItems<T> = (
  block_chunks: TBlockChunks,
  x: number,
  z: number,
  radius: number,
) => T[];

/** Whether a chunk's square comes within `radius` of (x, z). */
export function isChunkWithin(
  min_x: number,
  min_z: number,
  chunk_size: number,
  x: number,
  z: number,
  radius: number,
): boolean {
  const nx: number = Math.max(min_x, Math.min(x, min_x + chunk_size));
  const nz: number = Math.max(min_z, Math.min(z, min_z + chunk_size));
  return Math.hypot(nx - x, nz - z) <= radius;
}

export function createNearbyChunkItems<T>(
  derive: (chunk: TBlockChunk) => readonly T[],
  chunk_size: number = DefaultChunkSize,
): TNearbyChunkItems<T> {
  const perChunk = createPerChunkDerivation((chunk, chunk_id): IChunkItems<T> => {
    const [cx, cz] = parseBlockChunkId(chunk_id);
    return { min_x: cx * chunk_size, min_z: cz * chunk_size, items: derive(chunk) };
  });
  return (block_chunks, x, z, radius) => {
    const found: T[] = [];
    for (const chunk of perChunk(block_chunks)) {
      if (
        chunk.items.length > 0 &&
        isChunkWithin(chunk.min_x, chunk.min_z, chunk_size, x, z, radius)
      ) {
        for (const item of chunk.items) {
          found.push(item);
        }
      }
    }
    return found;
  };
}
