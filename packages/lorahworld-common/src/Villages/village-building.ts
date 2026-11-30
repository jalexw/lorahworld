// village-building.ts
//
// A building of a village as laid out — a prefab at an anchor (in cells
// from the village's centre) and a quarter turn — and what follows from
// it: the cells it claims, the way its front (its door) faces, and the
// spot just before its door, to one side, where a villager stands. Pure.

import { getPrefabDefinition } from "@/Prefabs/prefabs/registry";
import type { PrefabId, PrefabRotation } from "@/Prefabs/PrefabType";
import type { IVillageRect } from "./village-rect";

export interface IVillageBuilding {
  readonly prefab_id: PrefabId;
  /** Its anchor, from the village's centre. */
  readonly x: number;
  readonly z: number;
  /** Quarter turns clockwise from above; 0 faces its front (its door) south. */
  readonly rotation: PrefabRotation;
}

const relativeRects = new Map<string, IVillageRect>();

/** The cells a prefab claims about its anchor at a turn (cached: its bounds walk every voxel). */
function relativeRect(prefab_id: PrefabId, rotation: PrefabRotation): IVillageRect {
  const key = `${prefab_id}:${rotation}`;
  let rect = relativeRects.get(key);
  if (!rect) {
    const bounds = getPrefabDefinition(prefab_id).bounds({ anchor: [0, 0, 0], rotation, seed: 0 });
    rect = { min_x: bounds.min[0], min_z: bounds.min[2], max_x: bounds.max[0], max_z: bounds.max[2] };
    relativeRects.set(key, rect);
  }
  return rect;
}

/** The cells a building claims, from the village's centre. */
export function villageBuildingRect(building: IVillageBuilding): IVillageRect {
  const rect = relativeRect(building.prefab_id, building.rotation);
  return {
    min_x: rect.min_x + building.x,
    min_z: rect.min_z + building.z,
    max_x: rect.max_x + building.x,
    max_z: rect.max_z + building.z,
  };
}

/** The unit step a building's front faces: south, west, north, east for turns 0-3. */
export function villageFrontDirection(rotation: PrefabRotation): readonly [dx: number, dz: number] {
  return ([[0, 1], [-1, 0], [0, -1], [1, 0]] as const)[rotation];
}

/** The yaw that faces a direction (forward = (sin(yaw), cos(yaw))). */
export function yawFacing(dx: number, dz: number): number {
  return Math.atan2(dx, dz);
}

/**
 * Where a villager stands before a building: the cell just in front of its
 * claimed cells, two along from its door to the side, facing out.
 */
export function villageBuildingFrontPost(building: IVillageBuilding): {
  x: number;
  z: number;
  facing_yaw: number;
} {
  const rect = villageBuildingRect(building);
  const [dx, dz] = villageFrontDirection(building.rotation);
  const facing_yaw = yawFacing(dx, dz);
  if (dz !== 0) {
    const z = dz > 0 ? rect.max_z + 1 : rect.min_z - 1;
    return { x: Math.min(rect.max_x, building.x + 2), z, facing_yaw };
  }
  const x = dx > 0 ? rect.max_x + 1 : rect.min_x - 1;
  return { x, z: Math.min(rect.max_z, building.z + 2), facing_yaw };
}
