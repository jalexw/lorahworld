// solid-columns.ts
//
// The loaded solid blocks by lattice column — the cells over a point that
// keep the sky off it — worked out a chunk record at a time and kept while
// that record is the same object (chunk records are immutable, see
// `stores/block-chunks/`), so a streamed payload or an edit costs the
// chunks it touched, never every loaded block, and a lookup is a couple of
// map reads. Only solid blocks count: leaves, plants and portals let the
// rain through. Pure: the lookup takes the chunk map it reads.

import { getBlockTypeDefinition, type WorldBlockDefinition } from "@lorahworld/common/Blocks";
import { blockChunkIdOfCell, type TBlockChunk, type TBlockChunks } from "@/stores/block-chunks";

/**
 * A column's key within one chunk's record (a chunk is a few cells wide,
 * so no two of its columns collide).
 */
export function solidColumnKey(x: number, z: number): number {
  return x * 65536 + z;
}

/** One chunk's solid block cells by column: the lattice y of each, ascending. */
export function solidColumnsOfChunk(blocks: Iterable<WorldBlockDefinition>): Map<number, number[]> {
  const columns = new Map<number, number[]>();
  for (const block of blocks) {
    if (!getBlockTypeDefinition(block.block_type).solid) {
      continue;
    }
    const [x, y, z] = block.position;
    const key: number = solidColumnKey(x, z);
    const cells = columns.get(key);
    if (cells) {
      cells.push(y);
    } else {
      columns.set(key, [y]);
    }
  }
  for (const cells of columns.values()) {
    cells.sort((a, b) => a - b);
  }
  return columns;
}

/** The solid cells (lattice y, ascending) in the column (x, z) of the loaded blocks, if any. */
export type TSolidColumnLookup = (
  chunks: TBlockChunks,
  x: number,
  z: number,
) => readonly number[] | undefined;

/** A lookup that indexes each chunk record the first time a column in it is asked for. */
export function createSolidColumnLookup(): TSolidColumnLookup {
  const indexed = new WeakMap<TBlockChunk, Map<number, number[]>>();
  return (chunks, x, z) => {
    const chunk: TBlockChunk | undefined = chunks.get(blockChunkIdOfCell(x, z));
    if (!chunk) {
      return undefined;
    }
    let columns = indexed.get(chunk);
    if (!columns) {
      columns = solidColumnsOfChunk(chunk.values());
      indexed.set(chunk, columns);
    }
    return columns.get(solidColumnKey(x, z));
  };
}
