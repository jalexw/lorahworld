// terrain-generation-journal.ts
//
// The chunks TerrainMap has generated into a world's terrain record, in
// order, so whatever indexes the terrain (the world collision cache) can
// add just the new chunks' pieces instead of re-listing the whole record
// to notice it grew. Kept beside the record (a WeakMap keyed by its
// `terrains` object) so the game state schema is untouched; terrain loaded
// from Postgres is in the record before anything indexes it.

const journals = new WeakMap<object, string[]>();

/** Note that TerrainMap generated a chunk's terrain into `terrains`. */
export function noteChunkTerrainGenerated(terrains: object, chunk_id: string): void {
  const journal = journals.get(terrains);
  if (journal) {
    journal.push(chunk_id);
  } else {
    journals.set(terrains, [chunk_id]);
  }
}

/** Every chunk generated into `terrains` so far, oldest first. */
export function getTerrainGenerationJournal(terrains: object): readonly string[] {
  return journals.get(terrains) ?? [];
}
