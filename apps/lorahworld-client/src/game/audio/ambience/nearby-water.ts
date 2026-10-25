// nearby-water.ts
//
// How much open water is round the listener, for the surf: the loaded
// water sampled under the listener and on three rings about it (eight
// points each), giving how close the nearest water is (`near`, counting the
// height above it too, so a cliff top over the sea hears the surf faintly)
// and how much of the surroundings it covers (`expanse`, mostly from the
// outer rings: a pond barely registers, a sea shore does). Run on a
// throttle, not every frame. Writes into the result it is given. Pure.

import type { TWaterLevelSampler } from "@lorahworld/common/TerrainGeometry";

export interface INearbyWater {
  /** 1 with water within `WATER_NEAR_DISTANCE`, fading to 0 at `WATER_FAR_DISTANCE`. */
  near: number;
  /** The share of the surroundings that is open water, in [0, 1]. */
  expanse: number;
}

/** The rings' radii (world units) and how much each counts toward the expanse. */
export const WATER_PROBE_RADII = [5, 12, 24] as const satisfies readonly number[];
const RING_EXPANSE_WEIGHTS = [0.15, 0.35, 0.5] as const;
export const WATER_PROBE_DIRECTIONS = 8 as const satisfies number;

/** Water nearer than this is as loud as it gets; farther than this, unheard. */
export const WATER_NEAR_DISTANCE = 4 as const satisfies number;
export const WATER_FAR_DISTANCE = 34 as const satisfies number;

const DIRECTION_X = new Float64Array(WATER_PROBE_DIRECTIONS);
const DIRECTION_Z = new Float64Array(WATER_PROBE_DIRECTIONS);
for (let i = 0; i < WATER_PROBE_DIRECTIONS; i++) {
  DIRECTION_X[i] = Math.cos((i / WATER_PROBE_DIRECTIONS) * Math.PI * 2);
  DIRECTION_Z[i] = Math.sin((i / WATER_PROBE_DIRECTIONS) * Math.PI * 2);
}

export function createNearbyWater(): INearbyWater {
  return { near: 0, expanse: 0 };
}

/** How near a body of water at a distance sounds, in [0, 1]. */
export function waterNearness(distance: number): number {
  if (!Number.isFinite(distance)) {
    return 0;
  }
  const t: number = Math.min(1, Math.max(0, (distance - WATER_NEAR_DISTANCE) / (WATER_FAR_DISTANCE - WATER_NEAR_DISTANCE)));
  return 1 - t * t * (3 - 2 * t);
}

/** Measure the water round (x, y, z) into `out`. */
export function measureNearbyWater(
  sampleWater: TWaterLevelSampler,
  x: number,
  y: number,
  z: number,
  out: INearbyWater = createNearbyWater(),
): INearbyWater {
  let nearest: number = Infinity;
  const below: number | null = sampleWater(x, z);
  if (below !== null) {
    nearest = Math.max(0, y - below);
  }
  let expanse = 0;
  for (let ring = 0; ring < WATER_PROBE_RADII.length; ring++) {
    const radius: number = WATER_PROBE_RADII[ring]!;
    let wet = 0;
    for (let i = 0; i < WATER_PROBE_DIRECTIONS; i++) {
      const level: number | null = sampleWater(x + DIRECTION_X[i]! * radius, z + DIRECTION_Z[i]! * radius);
      if (level !== null) {
        wet++;
        nearest = Math.min(nearest, Math.hypot(radius, Math.max(0, y - level)));
      }
    }
    expanse += (RING_EXPANSE_WEIGHTS[ring]! * wet) / WATER_PROBE_DIRECTIONS;
  }
  out.near = waterNearness(nearest);
  out.expanse = Math.min(1, expanse);
  return out;
}
