// unbuilt-ground.ts
//
// The biome_v2 ground before any structure has levelled a clearing in it:
// the natural ground, with the spawn plaza's level square blended into it
// and the starting lands around it raised out of the sea. Pure in the seed
// and a world point.

import { SPAWN_PLAZA_CHUNK_RADIUS } from "../../hills-terrain-generator";
import {
  GROUND_DETAIL_TOTAL_AMPLITUDE,
  groundDetail,
  naturalGroundHeight,
  smoothstep,
} from "./natural-height";
import {
  SEA_LEVEL,
  SPAWN_PLAZA_BLEND,
  SPAWN_PLAZA_HEIGHT,
  STARTING_LAND_FADE,
  STARTING_LAND_MIN_HEIGHT,
  STARTING_LAND_RADIUS,
  STARTING_LAND_ROLL,
} from "./constants";

/** How far (world units) a point lies from the spawn plaza's square (0 on it). */
export function distanceFromSpawnPlaza(x: number, z: number, chunk_size: number): number {
  const min = -SPAWN_PLAZA_CHUNK_RADIUS * chunk_size;
  const max = (SPAWN_PLAZA_CHUNK_RADIUS + 1) * chunk_size;
  const dx = Math.max(min - x, 0, x - max);
  const dz = Math.max(min - z, 0, z - max);
  return Math.hypot(dx, dz);
}

/**
 * How much of the spawn plaza's level ground there is at world (x, z): 1
 * on the plaza's chunks, fading to 0 SPAWN_PLAZA_BLEND units beyond them.
 */
export function spawnPlazaWeight(x: number, z: number, chunk_size: number): number {
  return 1 - smoothstep(0, SPAWN_PLAZA_BLEND, distanceFromSpawnPlaza(x, z, chunk_size));
}

/**
 * How firmly the starting lands hold the ground out of the sea at world
 * (x, z): 1 within STARTING_LAND_RADIUS - STARTING_LAND_FADE of the plaza,
 * fading to 0 at STARTING_LAND_RADIUS.
 */
export function startingLandWeight(x: number, z: number, chunk_size: number): number {
  return (
    1 -
    smoothstep(
      STARTING_LAND_RADIUS - STARTING_LAND_FADE,
      STARTING_LAND_RADIUS,
      distanceFromSpawnPlaza(x, z, chunk_size),
    )
  );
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
  let ground = naturalGroundHeight(seed, x, z, chunk_size);
  // Raised land keeps a gentle roll, from just proud of the water up to
  // STARTING_LAND_ROLL above it, rather than lying dead flat
  const raised =
    SEA_LEVEL +
    STARTING_LAND_MIN_HEIGHT +
    STARTING_LAND_ROLL * (0.5 + (0.5 * groundDetail(seed, x, z)) / GROUND_DETAIL_TOTAL_AMPLITUDE);
  if (ground < raised) {
    ground += (raised - ground) * startingLandWeight(x, z, chunk_size);
  }
  return ground + (SPAWN_PLAZA_HEIGHT - ground) * plaza;
}
