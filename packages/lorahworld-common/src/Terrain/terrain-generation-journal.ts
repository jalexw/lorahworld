// terrain-generation-journal.ts
//
// What changed in a world's terrain record, in order — the chunks TerrainMap
// generated into it, and the tiles the map editor's brush replaced (see
// `@/MapEditor`) — so whatever indexes the terrain (the world collision
// cache) can add the new pieces and drop the replaced ones instead of
// re-listing the whole record to notice it changed. Each entry names the
// definitions that left and came, so replaying them is exact however many
// pile up between two looks. Kept beside the record (a WeakMap keyed by its
// `terrains` object) so the game state schema is untouched; terrain loaded
// from Postgres is in the record before anything indexes it.

import type { TerrainDefinition } from "./Terrain";

export interface ITerrainJournalEntry {
  readonly chunk_id: string;
  /** Definitions no longer in the record (a replaced tile's old self). */
  readonly removed: readonly TerrainDefinition[];
  /** Definitions now in it. */
  readonly added: readonly TerrainDefinition[];
}

const journals = new WeakMap<object, ITerrainJournalEntry[]>();

function note(terrains: object, entry: ITerrainJournalEntry): void {
  const journal = journals.get(terrains);
  if (journal) {
    journal.push(entry);
  } else {
    journals.set(terrains, [entry]);
  }
}

/** Note that TerrainMap generated a chunk's terrain into `terrains`. */
export function noteChunkTerrainGenerated(
  terrains: object,
  chunk_id: string,
  added: readonly TerrainDefinition[],
): void {
  note(terrains, { chunk_id, removed: [], added });
}

/** Note that a chunk's tile was replaced in `terrains` (the record already holds the new one). */
export function noteChunkTerrainReplaced(
  terrains: object,
  chunk_id: string,
  removed: TerrainDefinition,
  added: TerrainDefinition,
): void {
  note(terrains, { chunk_id, removed: [removed], added: [added] });
}

/** Everything noted of `terrains` so far, oldest first. */
export function getTerrainGenerationJournal(terrains: object): readonly ITerrainJournalEntry[] {
  return journals.get(terrains) ?? [];
}
