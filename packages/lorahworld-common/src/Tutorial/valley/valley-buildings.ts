// valley-buildings.ts
//
// The tutorial vale's village as placed (see `valley-plan.ts`, which
// re-exports it): every prefab on the valley floor at its anchor and turn,
// and the lamp posts lighting the road. All in world block cells (x east,
// z south).

import type { PrefabId, PrefabRotation } from "@/Prefabs/PrefabType";
import type { BlockCellPosition } from "@/Blocks/Block";

/** A prefab of the village, as placed. */
export interface IValleyBuilding {
  readonly prefab_id: PrefabId;
  readonly x: number;
  readonly z: number;
  readonly rotation: PrefabRotation;
}

/**
 * The village, on the valley floor at its level (the armoury, on the
 * terrace, is apart): the fountain in the middle of the square with market
 * stalls facing it from either side, the houses, the farm, the meadow's
 * gazebo by the pond and its well, the windmill below the terrace, the
 * watchtower and the chapel by the rift.
 */
export const VALLEY_BUILDINGS: readonly IValleyBuilding[] = [
  { prefab_id: "village_fountain", x: 62, z: 34, rotation: 0 },
  { prefab_id: "market_stall", x: 57, z: 26, rotation: 0 },
  { prefab_id: "market_stall", x: 59, z: 42, rotation: 2 },
  { prefab_id: "market_stall", x: 66, z: 42, rotation: 2 },
  { prefab_id: "cottage", x: 47, z: 21, rotation: 0 },
  { prefab_id: "apiary", x: 56, z: 19, rotation: 0 },
  { prefab_id: "log_cabin", x: 71, z: 23, rotation: 0 },
  { prefab_id: "cottage", x: 52, z: 45, rotation: 2 },
  { prefab_id: "barn", x: 75, z: 45, rotation: 2 },
  { prefab_id: "wheat_field", x: 36, z: 42, rotation: 0 },
  { prefab_id: "animal_pen", x: 21, z: 42, rotation: 0 },
  { prefab_id: "gazebo", x: 25, z: 20, rotation: 0 },
  { prefab_id: "water_well", x: 13, z: 25, rotation: 0 },
  { prefab_id: "windmill", x: 91, z: 45, rotation: 2 },
  { prefab_id: "watchtower", x: 117, z: 21, rotation: 0 },
  { prefab_id: "chapel", x: 119, z: 36, rotation: 3 },
];

/**
 * Lamp posts beside the road — an oak post with a lantern on it — lighting
 * the way from the meadow to the terrace's steps at night (the cells of
 * their posts, on the floor).
 */
export const VALLEY_LAMP_POSTS: readonly BlockCellPosition[] = [
  [30, 0, 28],
  [44, 0, 34],
  [52, 0, 30],
  [72, 0, 33],
  [82, 0, 33],
];
