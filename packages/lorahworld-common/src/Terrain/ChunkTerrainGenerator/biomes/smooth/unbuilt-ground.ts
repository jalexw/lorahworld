// unbuilt-ground.ts
//
// The biome_v2 ground before any structure has levelled a clearing in it:
// the natural ground, with the spawn plaza's level square blended into it.
// Pure in the seed and a world point.

import { SPAWN_PLAZA_CHUNK_RADIUS } from "../../hills-terrain-generator";
import { naturalGroundHeight, smoothstep } from "./natural-height";
import { SPAWN_PLAZA_BLEND, SPAWN_PLAZA_HEIGHT } from "./constants";

/**
 * How much of the spawn plaza's level ground there is at world (x, z): 1
 * on the plaza's chunks, fading to 0 SPAWN_PLAZA_BLEND units beyond them.
 */
export function spawnPlazaWeight(x: number, z: number, chunk_size: number): number {
  const min = -SPAWN_PLAZA_CHUNK_RADIUS * chunk_size;
  const max = (SPAWN_PLAZA_CHUNK_RADIUS + 1) * chunk_size;
  const dx = Math.max(min - x, 0, x - max);
  const dz = Math.max(min - z, 0, z - max);
  return 1 - smoothstep(0, SPAWN_PLAZA_BLEND, Math.hypot(dx, dz));
}

/** The ground height at world (x, z) before any structure is built. */
export function unbuiltGroundHeight(
  seed: number,
  x: number,
  z: number,
  chunk_size: number,
): number {
  const plaza = spawnPlazaWeight(x, z, chunk_size);
  if (plaza >= 1) {
    return SPAWN_PLAZA_HEIGHT;
  }
  const natural = naturalGroundHeight(seed, x, z, chunk_size);
  return natural + (SPAWN_PLAZA_HEIGHT - natural) * plaza;
}
