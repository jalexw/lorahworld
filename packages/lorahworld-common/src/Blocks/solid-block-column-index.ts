// solid-block-column-index.ts
//
// The solid voxel blocks indexed by lattice column (each column's cell y
// indices, ascending) — what player bodies collide with besides terrain.
// A column lies in exactly one chunk, so the index is kept per chunk: after
// edits it re-reads just the chunks that changed (see
// block-chunk-revisions.ts) rather than every block in the world.

import { getBlockTypeDefinition } from "./BlockType";
import type { IWorldBlockData } from "./WorldBlockData";
import type { TSolidBlockColumnSampler } from "@/physics/collision/WorldCollision";

type ColumnKey = `${number},${number}`;

export class SolidBlockColumnIndex {
  private readonly columns = new Map<ColumnKey, number[]>();
  private readonly columnsByChunk = new Map<string, ColumnKey[]>();

  /** Index every chunk of a world's block record. */
  public static fromWorldBlocks(data: IWorldBlockData): SolidBlockColumnIndex {
    const index = new SolidBlockColumnIndex();
    for (const chunk_id in data.chunks) {
      index.indexChunk(data, chunk_id);
    }
    return index;
  }

  /** Re-read one chunk's solid blocks (after blocks in it changed). */
  public rebuildChunk(data: IWorldBlockData, chunk_id: string): void {
    for (const column of this.columnsByChunk.get(chunk_id) ?? []) {
      this.columns.delete(column);
    }
    this.columnsByChunk.delete(chunk_id);
    this.indexChunk(data, chunk_id);
  }

  public readonly cellsInColumn: TSolidBlockColumnSampler = (cell_x, cell_z) =>
    this.columns.get(`${cell_x},${cell_z}`);

  private indexChunk(data: IWorldBlockData, chunk_id: string): void {
    const added: ColumnKey[] = [];
    for (const key of data.chunks[chunk_id] ?? []) {
      const block = data.blocks[key];
      if (!block || !getBlockTypeDefinition(block.block_type).solid) {
        continue;
      }
      const [bx, by, bz] = block.position;
      const column: ColumnKey = `${bx},${bz}`;
      const cells = this.columns.get(column);
      if (cells) {
        cells.push(by);
      } else {
        this.columns.set(column, [by]);
        added.push(column);
      }
    }
    for (const column of added) {
      this.columns.get(column)!.sort((a, b) => a - b);
    }
    if (added.length > 0) {
      this.columnsByChunk.set(chunk_id, added);
    }
  }
}
