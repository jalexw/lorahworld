// firefly-field.ts
//
// Where fireflies live: on a grid of square cells fixed in the world (see
// `../shared/life-cell-field.ts`), each cell judged once by its ground —
// grass and the autumn forests' floor, a little on dry grass, never on
// snow, sand, dirt, stone or gravel — with many more near water, and a
// few out over the water's edge. A cell's fireflies get a home point
// (hovering a little over the ground or the water there) and their own
// pace, wander and blink, all hashed from the world and the cell, so the
// same fireflies are always in the same meadow. Pure: the terrain comes in
// as samplers.

import type { TerrainType } from "@lorahworld/common/Terrain";
import type {
  TGroundHeightSampler,
  TSurfaceTypeSampler,
  TWaterLevelSampler,
} from "@lorahworld/common/TerrainGeometry";
import { atmosphereHash01 } from "@/game/world/atmosphere/atmosphere-hash";

/** Width of a firefly cell, world units. */
export const FIREFLY_CELL_SIZE = 4 as const satisfies number;
/** Fireflies a cell of the best ground has on average (before the water boost). */
export const FIREFLY_DENSITY = 0.8 as const satisfies number;
/** How many times more fireflies a cell has with water within reach. */
export const FIREFLY_NEAR_WATER_BOOST = 2.2 as const satisfies number;
/** How far from a cell's centre water counts as near (world units). */
export const FIREFLY_WATER_REACH = 5 as const satisfies number;
/** A cell out over the water has this share of its shore's fireflies. */
export const FIREFLY_OVER_WATER_SHARE = 0.6 as const satisfies number;
export const FIREFLY_MAX_PER_CELL = 4 as const satisfies number;
/** How high fireflies hover over the ground, and over water (world units). */
export const FIREFLY_HOVER_OVER_GROUND: readonly [number, number] = [0.35, 2.2];
export const FIREFLY_HOVER_OVER_WATER: readonly [number, number] = [0.25, 1.2];

/** How much each ground suits fireflies (absent: not at all). */
export const FIREFLY_GROUND_WEIGHTS: Readonly<Partial<Record<TerrainType, number>>> = {
  GRASS: 1,
  AUTUMN_GRASS: 0.9,
  DRY_GRASS: 0.35,
};

export interface IFireflySamplers {
  height: TGroundHeightSampler;
  water: TWaterLevelSampler;
  surface: TSurfaceTypeSampler;
}

/** One firefly's home and character. */
export interface IFireflyAnchor {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  /** How far it strays from home (world units). */
  readonly wander: number;
  /** Its pace, radians per second of the wander's slowest wave. */
  readonly speed: number;
  readonly phase_x: number;
  readonly phase_y: number;
  readonly phase_z: number;
  /** Seconds between flashes, and where in the cycle it starts. */
  readonly blink_period: number;
  readonly blink_phase: number;
  /** 0 a cool yellow-green, 1 a warm yellow. */
  readonly tint: number;
}

const SALT = { count: 1, x: 2, z: 3, hover: 4, wander: 5, speed: 6, px: 7, py: 8, pz: 9, period: 10, blink: 11, tint: 12 } as const;

export function fireflyGroundWeight(surface: TerrainType | null): number {
  return surface === null ? 0 : FIREFLY_GROUND_WEIGHTS[surface] ?? 0;
}

const PROBES: readonly (readonly [number, number])[] = [
  [FIREFLY_WATER_REACH, 0],
  [-FIREFLY_WATER_REACH, 0],
  [0, FIREFLY_WATER_REACH],
  [0, -FIREFLY_WATER_REACH],
];

/**
 * Whether open water lies at a point: a lake or the sea over smooth ground
 * (the water sampler), or a flat sea tile (the terraced generators').
 */
export function isFireflyWaterAt(x: number, z: number, samplers: IFireflySamplers): boolean {
  return samplers.water(x, z) !== null || samplers.surface(x, z) === "OCEAN";
}

/** How many fireflies a cell of this ground has on average: 0 for none, undefined while unloaded. */
export function fireflyCellDensity(
  center_x: number,
  center_z: number,
  samplers: IFireflySamplers,
): number | undefined {
  const surface: TerrainType | null = samplers.surface(center_x, center_z);
  if (surface === null) {
    return undefined;
  }
  const wet: boolean = isFireflyWaterAt(center_x, center_z, samplers);
  let near_water: boolean = wet;
  let shore: number = 0;
  for (const [dx, dz] of PROBES) {
    const x: number = center_x + dx;
    const z: number = center_z + dz;
    if (isFireflyWaterAt(x, z, samplers)) {
      near_water = true;
    } else if (wet) {
      shore = Math.max(shore, fireflyGroundWeight(samplers.surface(x, z)));
    }
  }
  if (wet) {
    return shore * FIREFLY_OVER_WATER_SHARE * FIREFLY_DENSITY;
  }
  return fireflyGroundWeight(surface) * (near_water ? FIREFLY_NEAR_WATER_BOOST : 1) * FIREFLY_DENSITY;
}

function between(range: readonly [number, number], t: number): number {
  return range[0] + (range[1] - range[0]) * t;
}

/**
 * The fireflies of cell (cx, cz): null for none, undefined while its
 * ground is not loaded yet.
 */
export function evaluateFireflyCell(
  cx: number,
  cz: number,
  samplers: IFireflySamplers,
  world_seed: number,
  cell_size: number = FIREFLY_CELL_SIZE,
): IFireflyAnchor[] | null | undefined {
  const density: number | undefined = fireflyCellDensity(
    (cx + 0.5) * cell_size,
    (cz + 0.5) * cell_size,
    samplers,
  );
  if (density === undefined) {
    return undefined;
  }
  const hash = (salt: number, i: number): number => atmosphereHash01(world_seed, cx, cz, salt * 64 + i);
  const count: number = Math.min(FIREFLY_MAX_PER_CELL, Math.floor(density + hash(SALT.count, 0)));
  const anchors: IFireflyAnchor[] = [];
  for (let i = 0; i < count; i++) {
    const x: number = (cx + hash(SALT.x, i)) * cell_size;
    const z: number = (cz + hash(SALT.z, i)) * cell_size;
    const water: number | null = samplers.water(x, z);
    const over_water: boolean = water !== null || samplers.surface(x, z) === "OCEAN";
    if (!over_water && fireflyGroundWeight(samplers.surface(x, z)) <= 0) {
      // This corner of the cell is sand or stone: no firefly here
      continue;
    }
    const ground: number = samplers.height(x, z);
    const hover: number = between(
      over_water ? FIREFLY_HOVER_OVER_WATER : FIREFLY_HOVER_OVER_GROUND,
      hash(SALT.hover, i),
    );
    anchors.push({
      x,
      y: (water === null ? ground : Math.max(ground, water)) + hover,
      z,
      wander: 0.6 + 1.2 * hash(SALT.wander, i),
      speed: 0.25 + 0.35 * hash(SALT.speed, i),
      phase_x: hash(SALT.px, i) * Math.PI * 2,
      phase_y: hash(SALT.py, i) * Math.PI * 2,
      phase_z: hash(SALT.pz, i) * Math.PI * 2,
      blink_period: 2.2 + 3.3 * hash(SALT.period, i),
      blink_phase: hash(SALT.blink, i),
      tint: hash(SALT.tint, i),
    });
  }
  return anchors.length > 0 ? anchors : null;
}
