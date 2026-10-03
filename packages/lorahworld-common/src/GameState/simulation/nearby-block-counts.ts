// nearby-block-counts.ts
//
// The farming step asks, for every growing bee hive once a second, how many
// flowers lie in an 11 × 11 × 7 box around it: 847 cell lookups a hive, so a
// long-lived world with a couple of hundred wild hives spent 70-90 ms on one
// tick every second doing it. The answer only changes when a block in the
// box changes, so it is cached per (cell, reach, types) and recounted only
// once a chunk the box overlaps has changed since (block-chunk-revisions.ts).

import type { BlockType } from "@/Blocks/BlockType";
import { blockCellMinCorner, type BlockCellPosition } from "@/Blocks/Block";
import type { IWorldBlockData } from "@/Blocks/WorldBlockData";
import { getBlockChunkRevision } from "@/Blocks/block-chunk-revisions";
import { findBlocksNearCell, type TBlockTypeLookup } from "@/Farming/farm-surroundings";

interface ICachedCount {
  /** Revisions of the chunks the box overlaps when it was counted. */
  signature: string;
  count: number;
}

const countCaches = new WeakMap<IWorldBlockData, Map<string, ICachedCount>>();

/** Past this many entries per tracked growing block, the cache starts over (hives come and go). */
const MAX_ENTRIES_PER_GROWING_BLOCK = 4 as const satisfies number;

function chunkRange(cell_index: number, radius: number, chunk_size: number): [number, number] {
  return [
    Math.floor(blockCellMinCorner(cell_index - radius) / chunk_size),
    Math.floor(blockCellMinCorner(cell_index + radius) / chunk_size),
  ];
}

function areaSignature(
  data: IWorldBlockData,
  cell: BlockCellPosition,
  radius: number,
  chunk_size: number,
): string {
  const [min_x, max_x] = chunkRange(cell[0], radius, chunk_size);
  const [min_z, max_z] = chunkRange(cell[2], radius, chunk_size);
  let signature = "";
  for (let chunk_x = min_x; chunk_x <= max_x; chunk_x++) {
    for (let chunk_z = min_z; chunk_z <= max_z; chunk_z++) {
      signature += `${getBlockChunkRevision(data, `(${chunk_x},${chunk_z})`)},`;
    }
  }
  return signature;
}

/**
 * How many blocks of `block_types` lie within reach of `cell` (exactly
 * `findBlocksNearCell(...).length`), from the cache when nothing near the
 * cell has changed since it was last counted.
 */
export function countBlocksNearCellCached(
  data: IWorldBlockData,
  blockTypeAt: TBlockTypeLookup,
  chunk_size: number,
  cell: BlockCellPosition,
  block_types: ReadonlySet<BlockType>,
  radius: number,
  vertical_radius: number,
): number {
  let cache = countCaches.get(data);
  if (!cache) {
    cache = new Map();
    countCaches.set(data, cache);
  }
  const key = `${cell[0]},${cell[1]},${cell[2]}|${radius}|${vertical_radius}|${[...block_types].sort().join("+")}`;
  const signature: string = areaSignature(data, cell, radius, chunk_size);
  const cached = cache.get(key);
  if (cached && cached.signature === signature) {
    return cached.count;
  }
  const count: number = findBlocksNearCell(blockTypeAt, cell, block_types, radius, vertical_radius).length;
  if (cache.size >= MAX_ENTRIES_PER_GROWING_BLOCK * Math.max(16, Object.keys(data.growth_progress).length)) {
    cache.clear();
  }
  cache.set(key, { signature, count });
  return count;
}
