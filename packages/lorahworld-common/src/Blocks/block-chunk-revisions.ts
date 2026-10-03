// block-chunk-revisions.ts
//
// When each chunk's blocks last changed, as the world block record's
// revision at that edit. Derived data that work cached per area reads to
// tell whether its area changed — a bee hive's flower count, a chunk's part
// of the collision index — without rescanning the world: an area is stale
// once any chunk it overlaps has a revision newer than the cache's.
//
// Kept beside the record rather than in it (a WeakMap per record object, so
// the game state schema and the wire are untouched) and bumped by the
// record's mutation helpers in WorldBlockData.ts. A copy of the record (a
// structured clone into a world worker) starts with no revisions — and any
// cache keyed by that copy starts empty too.

import type { IWorldBlockData } from "./WorldBlockData";

const chunkRevisions = new WeakMap<IWorldBlockData, Map<string, number>>();

/** Record that a chunk's blocks changed at the record's current revision. */
export function touchBlockChunk(data: IWorldBlockData, chunk_id: string): void {
  let revisions = chunkRevisions.get(data);
  if (!revisions) {
    revisions = new Map();
    chunkRevisions.set(data, revisions);
  }
  revisions.set(chunk_id, data.revision);
}

/** The record's revision when the chunk's blocks last changed (0: not since this record was made). */
export function getBlockChunkRevision(data: IWorldBlockData, chunk_id: string): number {
  return chunkRevisions.get(data)?.get(chunk_id) ?? 0;
}

/** The chunks whose blocks changed after `revision`. */
export function blockChunksChangedSince(data: IWorldBlockData, revision: number): string[] {
  const changed: string[] = [];
  for (const [chunk_id, chunk_revision] of chunkRevisions.get(data) ?? []) {
    if (chunk_revision > revision) {
      changed.push(chunk_id);
    }
  }
  return changed;
}
