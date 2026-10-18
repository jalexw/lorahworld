// spawn-distance.ts

/** How far (in chunks) a chunk lies from the world spawn, as the crow flies. */
export function chunkDistanceFromSpawn(chunk_x: number, chunk_y: number): number {
  return Math.hypot(chunk_x, chunk_y);
}
