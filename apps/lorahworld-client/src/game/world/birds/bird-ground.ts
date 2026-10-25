// bird-ground.ts
//
// What a bird sees beneath it, from the loaded terrain: open water or the
// ground's material (which decides the kind that gathers there), the
// height it flies over (the ground, or the water's surface over it) and
// whether open water is near (a gull's beach). The samplers are injected —
// the game hands in the terrain-only ones (`terrain/terrain-only-sampler.ts`)
// — so this is pure and testable.

import type {
  TGroundHeightSampler,
  TSurfaceTypeSampler,
  TWaterLevelSampler,
} from "@lorahworld/common/TerrainGeometry";
import type { BirdGround } from "./bird-kinds";

export interface IBirdTerrainSamplers {
  readonly ground: TGroundHeightSampler;
  readonly water: TWaterLevelSampler;
  readonly surface: TSurfaceTypeSampler;
}

/** How far round a spot open water may lie for a coastal kind to gather there. */
export const COASTAL_WATER_RADIUS = 28 as const satisfies number;

/** What lies under a point: open water, the ground's material, or null off the loaded terrain. */
export function birdGroundAt(samplers: IBirdTerrainSamplers, x: number, z: number): BirdGround | null {
  const type = samplers.surface(x, z);
  if (type === null) {
    return null;
  }
  if (type === "OCEAN" || samplers.water(x, z) !== null) {
    return "water";
  }
  return type;
}

/**
 * The height a bird flies over (or floats on, or stands on) at a point:
 * the ground, or the open water's surface over it; null off the loaded
 * terrain.
 */
export function birdFloorAt(samplers: IBirdTerrainSamplers, x: number, z: number): number | null {
  if (samplers.surface(x, z) === null) {
    return null;
  }
  const ground: number = samplers.ground(x, z);
  const water: number | null = samplers.water(x, z);
  return water !== null && water > ground ? water : ground;
}

const NEAR_DIRECTIONS: readonly (readonly [number, number])[] = [
  [1, 0],
  [0.7071, 0.7071],
  [0, 1],
  [-0.7071, 0.7071],
  [-1, 0],
  [-0.7071, -0.7071],
  [0, -1],
  [0.7071, -0.7071],
];

/** Whether open water lies within `radius` of a point (the point, and two rings round it). */
export function isWaterNear(
  samplers: IBirdTerrainSamplers,
  x: number,
  z: number,
  radius: number = COASTAL_WATER_RADIUS,
): boolean {
  if (birdGroundAt(samplers, x, z) === "water") {
    return true;
  }
  for (const ring of [radius / 2, radius]) {
    for (const [dx, dz] of NEAR_DIRECTIONS) {
      if (birdGroundAt(samplers, x + dx * ring, z + dz * ring) === "water") {
        return true;
      }
    }
  }
  return false;
}
