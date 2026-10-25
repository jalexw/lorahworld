// footstep-ground.ts
//
// Which surface a footstep sounds on: the solid block under the feet (by
// its material) when standing on blocks, else the terrain's material there.
// Feet under the open water's surface make no step of their own — the water
// effects already slosh with every few strides through it
// (`world/water/WaterEffects.tsx` plays `wade`) — while feet right on the
// surface (walking on water) slap it lightly. Pure.

import type { BlockMaterial } from "@lorahworld/common/Blocks";
import type { TerrainType } from "@lorahworld/common/Terrain";
import {
  BLOCK_FOOTSTEP_SURFACES,
  TERRAIN_FOOTSTEP_SURFACES,
  type FootstepSurface,
} from "./footstep-surfaces";

/** Feet this far under the water's surface are wading (the splash's slosh plays instead). */
export const WADING_DEPTH = 0.01 as const satisfies number;
/** Feet within this of the surface, above it, are walking on the water. */
export const WATER_SURFACE_REACH = 0.05 as const satisfies number;

export interface IFootstepGround {
  feet_y: number;
  /** The open water's surface over the feet, or null where there is none. */
  water_level: number | null;
  /** The material of the solid block under the feet, or null on the terrain. */
  block_material: BlockMaterial | null;
  /** The terrain's material under the feet, or null off the loaded terrain. */
  terrain: TerrainType | null;
}

export function createFootstepGround(): IFootstepGround {
  return { feet_y: 0, water_level: null, block_material: null, terrain: null };
}

/** The surface the feet strike, or null while wading. */
export function resolveFootstepSurface(ground: IFootstepGround): FootstepSurface | null {
  if (ground.water_level !== null) {
    if (ground.feet_y < ground.water_level - WADING_DEPTH) {
      return null;
    }
    if (ground.block_material === null && ground.feet_y <= ground.water_level + WATER_SURFACE_REACH) {
      return "water";
    }
  }
  if (ground.block_material !== null) {
    return BLOCK_FOOTSTEP_SURFACES[ground.block_material];
  }
  return ground.terrain ? TERRAIN_FOOTSTEP_SURFACES[ground.terrain] : "dirt";
}
