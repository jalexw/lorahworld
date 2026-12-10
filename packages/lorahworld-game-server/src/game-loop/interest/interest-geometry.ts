// interest-geometry.ts
//
// Whether something is in range of a player, measured the way the terrain
// is streamed: in chunks, as the Chebyshev ring one chunk sits in around
// another. A player's client holds the square of chunks within its render
// distance of the chunk they stand in, so "in range" is exactly "standing
// on terrain the client has". Something already in range stays in until it
// is a ring further out, so a mob pacing along a chunk border does not blink
// in and out of view.

import { chunkRing, type TChunkPair } from "../terrain-queries";

/**
 * How many rings beyond a player's range something already in range may go
 * before it counts as out of range.
 */
export const INTEREST_EXIT_MARGIN_CHUNKS = 1 as const satisfies number;

/** The chunk a world position stands in (as `ChunkCoordinates` reckons it, without the allocation). */
export function chunkPairOf(
  position: readonly [number, number, number],
  chunk_size: number,
): TChunkPair {
  return [Math.floor(position[0] / chunk_size), Math.floor(position[2] / chunk_size)];
}

/**
 * Whether something standing in chunk `entity` is in range of a player in
 * chunk `viewer` whose range is `range` rings — with the margin when it was
 * in range already.
 */
export function isWithinInterest(
  viewer: TChunkPair,
  entity: TChunkPair,
  range: number,
  was_in_range: boolean,
): boolean {
  return chunkRing(viewer, entity) <= range + (was_in_range ? INTEREST_EXIT_MARGIN_CHUNKS : 0);
}
