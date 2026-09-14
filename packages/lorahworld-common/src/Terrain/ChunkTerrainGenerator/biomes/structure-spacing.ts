// structure-spacing.ts
//
// The rule that keeps structures apart, as a standalone function of a chunk
// and a candidacy test: a chunk builds only if it out-ranks every other
// candidate within STRUCTURE_MIN_CHUNK_DISTANCE chunks.
//
// Ranking by a hash of the chunk keeps this independent of generation
// order — a chunk asks only about candidates, never about what any
// neighbour ended up building — and of any two candidates that close,
// exactly one out-ranks the other, so no two structures ever end up nearer
// than the spacing.

import { hashLatticePoint } from "../noise";
import {
  STRUCTURE_MIN_CHUNK_DISTANCE,
  STRUCTURE_PRIORITY_SEED_OFFSET,
} from "./constants";

/** Whether a chunk would build a structure if it stood alone. */
export type TIsStructureCandidate = (chunk_x: number, chunk_y: number) => boolean;

/** A candidate chunk's rank against the others crowding around it. */
export function chunkStructurePriority(
  seed: number,
  chunk_x: number,
  chunk_y: number,
): number {
  const priority_seed: number = (seed + STRUCTURE_PRIORITY_SEED_OFFSET) >>> 0;
  return hashLatticePoint(priority_seed, chunk_x * 89 - 13, chunk_y * 97 + 17);
}

/**
 * Whether a candidate chunk out-ranks every other candidate within
 * `STRUCTURE_MIN_CHUNK_DISTANCE` chunks of it. Equal priorities (the hash
 * lattice is finite) go to the lower chunk coordinate, so the ranking is a
 * total order and of any two neighbours exactly one wins.
 */
export function outranksNearbyStructureCandidates(
  seed: number,
  chunk_x: number,
  chunk_y: number,
  isCandidate: TIsStructureCandidate,
): boolean {
  const priority: number = chunkStructurePriority(seed, chunk_x, chunk_y);
  const reach: number = STRUCTURE_MIN_CHUNK_DISTANCE - 1;
  for (let dx = -reach; dx <= reach; dx++) {
    for (let dy = -reach; dy <= reach; dy++) {
      if (dx === 0 && dy === 0) {
        continue;
      }
      const nx: number = chunk_x + dx;
      const ny: number = chunk_y + dy;
      const other: number = chunkStructurePriority(seed, nx, ny);
      const neighbour_wins: boolean =
        other > priority ||
        (other === priority &&
          (nx < chunk_x || (nx === chunk_x && ny < chunk_y)));
      // Only a higher-ranked neighbour is worth the cost of working out
      // whether it is a candidate at all.
      if (neighbour_wins && isCandidate(nx, ny)) {
        return false;
      }
    }
  }
  return true;
}
