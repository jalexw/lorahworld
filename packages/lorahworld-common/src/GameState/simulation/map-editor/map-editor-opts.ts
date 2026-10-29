// map-editor-opts.ts
//
// What the map editor's acknowledged tools (a prefab set down, a stroke of
// the terrain brush) are resolved with, and the chunk bookkeeping both
// share: the chunks an area of the world covers, and whether every one of
// them has been generated. An edit reaching into a chunk that has not been
// generated yet is refused rather than made — the chunk's generation would
// later lay its own trees over it in memory, and its terrain would be
// generated afresh without the edit.

import type { TBlockEditLogEntry } from "@/Blocks/BlockEditLogEntry";
import type { LorahworldServerConfig } from "@/LorahworldServerConfig";
import type { ILorahworldServerGameState } from "../../game-state-schema";

export interface IMapEditorSimulationOpts {
  /** Mutated in place. */
  state: ILorahworldServerGameState;
  config: LorahworldServerConfig;
  /** Records the edit (one `mapEdited` entry) and any break it cut short. */
  logBlockEdit: (entry: TBlockEditLogEntry) => void;
}

/** Every chunk [x, y] an area of world cells (x / z, inclusive) touches. */
export function chunksCoveringCells(
  min: readonly [x: number, z: number],
  max: readonly [x: number, z: number],
  chunk_size: number,
): [chunk_x: number, chunk_y: number][] {
  const chunks: [number, number][] = [];
  for (let chunk_y = Math.floor(min[1] / chunk_size); chunk_y <= Math.floor(max[1] / chunk_size); chunk_y++) {
    for (let chunk_x = Math.floor(min[0] / chunk_size); chunk_x <= Math.floor(max[0] / chunk_size); chunk_x++) {
      chunks.push([chunk_x, chunk_y]);
    }
  }
  return chunks;
}

export function areChunksGenerated(
  state: ILorahworldServerGameState,
  chunks: readonly (readonly [number, number])[],
): boolean {
  return chunks.every(([x, y]) => (state.terrain.chunks[`(${x},${y})`]?.length ?? 0) > 0);
}

/**
 * Let go of every break in progress on a cell the edit changed (the block
 * a player was mining is gone, or another stands there now), announcing it
 * so clients clear the cracks.
 */
export function abandonBreaksOnCells(
  opts: IMapEditorSimulationOpts,
  cells: ReadonlySet<string>,
): void {
  for (const [uid, breaking] of Object.entries(opts.state.block_breaking)) {
    if (cells.has(breaking.position.join(","))) {
      delete opts.state.block_breaking[uid];
      opts.logBlockEdit({ kind: "blockBreakingStopped", position: breaking.position, by_uid: uid });
    }
  }
}
