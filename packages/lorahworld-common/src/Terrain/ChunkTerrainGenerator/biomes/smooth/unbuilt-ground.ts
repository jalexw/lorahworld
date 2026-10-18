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
import { createBoundedMemo } from "./bounded-memo";
import {
  SEA_LEVEL,
  SPAWN_PLAZA_BLEND,
  SPAWN_PLAZA_MIN_HEIGHT,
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

const plazaHeights = createBoundedMemo<number>(64);

/**
 * The spawn plaza's height: the natural ground at its centre, corners and
 * edge middles, averaged to the nearest whole block, and never below
 * SPAWN_PLAZA_MIN_HEIGHT.
 */
export function spawnPlazaHeight(seed: number, chunk_size: number): number {
  return plazaHeights.get(`${seed},${chunk_size}`, (): number => {
    const min = -SPAWN_PLAZA_CHUNK_RADIUS * chunk_size;
    const max = (SPAWN_PLAZA_CHUNK_RADIUS + 1) * chunk_size;
    const mid = (min + max) / 2;
    let total = 0;
    let samples = 0;
    for (const x of [min, mid, max]) {
      for (const z of [min, mid, max]) {
        total += naturalGroundHeight(seed, x, z, chunk_size);
        samples++;
      }
    }
    return Math.max(SPAWN_PLAZA_MIN_HEIGHT, Math.round(total / samples));
  });
}

/**
 * The ground height at world (x, z) before any structure is built, its
 * hills scaled by `hill_scale` (see `naturalGroundHeight`).
 */
export function unbuiltGroundHeight(
  seed: number,
  x: number,
  z: number,
  chunk_size: number,
  hill_scale: number = 1,
): number {
  const plaza = spawnPlazaWeight(x, z, chunk_size);
  const plaza_height = spawnPlazaHeight(seed, chunk_size);
  if (plaza >= 1) {
    return plaza_height;
  }
  let ground = naturalGroundHeight(seed, x, z, chunk_size, hill_scale);
  // Raised land keeps a gentle roll, from just proud of the water up to
  // STARTING_LAND_ROLL above it, rather than lying dead flat
  const raised =
    SEA_LEVEL +
    STARTING_LAND_MIN_HEIGHT +
    STARTING_LAND_ROLL * (0.5 + (0.5 * groundDetail(seed, x, z)) / GROUND_DETAIL_TOTAL_AMPLITUDE);
  if (ground < raised) {
    ground += (raised - ground) * startingLandWeight(x, z, chunk_size);
  }
  return ground + (plaza_height - ground) * plaza;
}
