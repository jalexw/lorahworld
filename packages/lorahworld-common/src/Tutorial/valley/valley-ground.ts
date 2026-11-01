// valley-ground.ts
//
// The vale's ground, a pure function of a world point (the same whatever the
// world's seed): a gently rolling floor, never below the ground of whole
// block 0, with level pads where things stand (the plazas, under every
// building, the terrace two blocks up) and a pond's bowl in the meadow;
// walls rising from the floor's edge — grassy foothills, then cliffs to the
// rim in steps, steep rock risers between grassy ledges (the renderer draws
// the steep columns as bare rock, the level ones as grass), rough with crags
// part way up —, the rim level for the ridge of crags standing on it, and
// peaks beyond.

import { valueNoise2d } from "@/Terrain/ChunkTerrainGenerator/noise";
import { getPrefabDefinition } from "@/Prefabs/prefabs/registry";
import {
  VALLEY_BUILDINGS,
  VALLEY_CLIFF_TERRACES,
  VALLEY_FOOTHILL_HEIGHT,
  VALLEY_FOOTHILL_RUN,
  VALLEY_POND,
  VALLEY_RIFT_PLAZA,
  VALLEY_RIM_FLAT_TO,
  VALLEY_RIM_HEIGHT,
  VALLEY_SPAWN_PLAZA,
  VALLEY_SQUARE,
  VALLEY_TERRACE,
  VALLEY_WALL_RUN,
  type IValleyPad,
  type IValleyRect,
} from "./valley-plan";
import { valleyEdgeDistance } from "./valley-spine";

const SEED = 0x7a11e1;

/** How far round a pad the ground blends back to its own. */
export const VALLEY_PAD_BLEND = 3 as const satisfies number;

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t: number = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/**
 * A rise from 0 to 1 cut into `steps` ledges: each step holds level for the
 * first part of its stretch and climbs in the rest, smoothly, so the whole
 * stays continuous and still reaches 1 at the top.
 */
export function terracedRise(rise: number, steps: number): number {
  const k: number = Math.max(0, Math.min(1, rise)) * steps;
  const step: number = Math.floor(k);
  return (step + smoothstep(0.4, 1, k - step)) / steps;
}

/** The floor's own gentle roll: between 0.05 and 0.45 blocks. */
function floorRoll(x: number, z: number): number {
  return 0.05 + 0.4 * (0.65 * valueNoise2d(SEED, x, z, 11) + 0.35 * valueNoise2d(SEED + 1, x, z, 5));
}

/** Rough crags part way up the cliffs (nothing on the foothills or at the rim). */
function wallRoughness(x: number, z: number, d: number): number {
  const from: number = VALLEY_FOOTHILL_RUN - 1;
  const to: number = VALLEY_WALL_RUN - 1;
  if (d <= from || d >= to) {
    return 0;
  }
  const bump: number = Math.sin((Math.PI * (d - from)) / (to - from)) ** 2;
  return bump * (4 * valueNoise2d(SEED + 2, x, z, 7) + 2 * valueNoise2d(SEED + 3, x, z, 3) - 2.5);
}

/** The mountains beyond the rim: rising to peaks some way off. */
function highland(x: number, z: number, d: number): number {
  const rise: number = smoothstep(VALLEY_RIM_FLAT_TO, VALLEY_RIM_FLAT_TO + 22, d);
  const ridged: number = 1 - Math.abs(2 * valueNoise2d(SEED + 4, x, z, 17) - 1);
  return rise * (6 + 14 * ridged * ridged + 4 * valueNoise2d(SEED + 5, x, z, 6));
}

/** The ground of the valley before anything is levelled. */
export function valleyNaturalHeight(x: number, z: number): number {
  const d: number = valleyEdgeDistance(x, z);
  const floor: number = floorRoll(x, z);
  if (d <= 0) {
    return floor;
  }
  const foothills: number = VALLEY_FOOTHILL_HEIGHT * smoothstep(0, VALLEY_FOOTHILL_RUN, d);
  const cliffs: number =
    (VALLEY_RIM_HEIGHT - VALLEY_FOOTHILL_HEIGHT - floor) *
    terracedRise(smoothstep(VALLEY_FOOTHILL_RUN - 2, VALLEY_WALL_RUN, d), VALLEY_CLIFF_TERRACES);
  return floor + foothills + cliffs + wallRoughness(x, z, d) + highland(x, z, d);
}

/** Every rectangle levelled to the floor's ground (0): under the village's buildings, a block round. */
let buildingPads: readonly IValleyRect[] | null = null;
export function valleyBuildingPads(): readonly IValleyRect[] {
  return (buildingPads ??= VALLEY_BUILDINGS.map((building): IValleyRect => {
    const { min, max } = getPrefabDefinition(building.prefab_id).bounds({
      anchor: [building.x, 0, building.z],
      rotation: building.rotation,
      seed: 0,
    });
    return { min_x: min[0] - 1, min_z: min[2] - 1, max_x: max[0] + 1, max_z: max[2] + 1 };
  }));
}

/** How far a point lies outside a rectangle of cells (0 inside). */
function rectDistance(rect: IValleyRect, x: number, z: number): number {
  const dx: number = Math.max(rect.min_x - x, 0, x - (rect.max_x + 1));
  const dz: number = Math.max(rect.min_z - z, 0, z - (rect.max_z + 1));
  return Math.hypot(dx, dz);
}

/** Level the ground towards `y` within `distance` of a pad's edge. */
function levelTowards(height: number, y: number, distance: number): number {
  if (distance <= 0) {
    return y;
  }
  const t: number = smoothstep(0, VALLEY_PAD_BLEND, distance);
  return y + (height - y) * t;
}

function padDistance(pad: IValleyPad, x: number, z: number): number {
  return Math.max(0, Math.hypot(x - pad.x, z - pad.z) - pad.radius);
}

/** Whether a lattice vertex lies on the terrace's top (inside its retaining wall). */
export function isTerraceTopVertex(x: number, z: number): boolean {
  return (
    x >= VALLEY_TERRACE.min_x + 1 &&
    x <= VALLEY_TERRACE.max_x &&
    z >= VALLEY_TERRACE.min_z + 1 &&
    z <= VALLEY_TERRACE.max_z
  );
}

/** The terrace with a block's margin round its wall (levelled to the floor). */
const TERRACE_MARGIN: IValleyRect = {
  min_x: VALLEY_TERRACE.min_x - 2,
  min_z: VALLEY_TERRACE.min_z - 1,
  max_x: VALLEY_TERRACE.max_x + 1,
  max_z: VALLEY_TERRACE.max_z + 1,
};

/**
 * The vale's ground at a world point. The terrace's top is exact at its
 * height (and its rim, under the retaining wall's blocks, slopes down to
 * the floor out of sight); everything else levelled stands at the floor's
 * whole block 0.
 */
export function valleyGroundHeight(x: number, z: number): number {
  if (isTerraceTopVertex(x, z)) {
    return VALLEY_TERRACE.height;
  }
  let height: number = valleyNaturalHeight(x, z);
  for (const pad of [VALLEY_SPAWN_PLAZA, VALLEY_SQUARE, VALLEY_RIFT_PLAZA]) {
    height = levelTowards(height, pad.y, padDistance(pad, x, z));
  }
  for (const rect of [...valleyBuildingPads(), TERRACE_MARGIN]) {
    height = levelTowards(height, 0, rectDistance(rect, x, z));
  }
  const pond: number = Math.hypot(x - VALLEY_POND.x, z - VALLEY_POND.z) / VALLEY_POND.radius;
  if (pond < 1) {
    height -= VALLEY_POND.depth * (1 - pond * pond) ** 1.5 + 0.2 * (1 - pond);
  }
  return height;
}
