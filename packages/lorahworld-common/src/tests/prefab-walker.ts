// prefab-walker.ts
//
// Walking through a prefab the way a player walks, for its tests: a body as
// tall as the default character, stepped by the same `stepPlayerMovement`
// the server simulates with, steered from cell to cell over flat ground
// with the prefab standing on it, and every step it passed into a block
// noted.

import { blockCellCenter, type WorldBlockDefinition } from "@/Blocks/Block";
import { createWorldCollision } from "@/Blocks/block-collision";
import type { TerrainDefinition } from "@/Terrain";
import { fullSprintStamina, SPRINT_STAMINA_BASE_MAX, stepPlayerMovement } from "@/physics";
import { getPlayerCollisionBody } from "@/player/character-metrics";
import { getPrefabDefinition, type PrefabId } from "@/Prefabs";
import { blockOverlapDepth, headingTowards, parkourInput, PARKOUR_OVERLAP_TOLERANCE } from "./parkour-runner";

/** Flat grass under the anchor: its ground layer rests on it. */
const GROUND: TerrainDefinition = {
  type: "terrain",
  terrain_type: "GRASS",
  geometry_type: "flat",
  id: "5b0c1e2a-7d3f-4e8a-9c6b-1f2e3d4c5b6a",
  width: 80,
  length: 80,
  origin: [-40, 0, -40],
};

/** A cell along the way, as (dx, dz) from the prefab's anchor. */
export type TCell = readonly [dx: number, dz: number];

export interface IWalk {
  /** Whether the body reached the last cell. */
  arrived: boolean;
  /** Where its feet were at the end. */
  feet_y: number;
  /** Steps on which it passed into a block. */
  violations: string[];
}

/** Steer a body from `path[0]` through each next cell's middle in turn, never jumping. */
export function walkPrefab(prefab_id: PrefabId, path: readonly TCell[], max_steps = 4000): IWalk {
  const blocks: WorldBlockDefinition[] = getPrefabDefinition(prefab_id).place({
    anchor: [0, 0, 0],
    rotation: 0,
    seed: 1,
  }).blocks;
  const world = createWorldCollision([GROUND], blocks, 10);
  const body = getPlayerCollisionBody(null);
  const [start_x, start_z] = path[0]!;
  let state = {
    position: [blockCellCenter(start_x), 0, blockCellCenter(start_z)] as [number, number, number],
    velocity: [0, 0, 0] as [number, number, number],
    stamina: fullSprintStamina(SPRINT_STAMINA_BASE_MAX),
  };
  const violations: string[] = [];
  let next = 1;
  for (let step = 0; step < max_steps && next < path.length; step++) {
    const [cx, cz] = path[next]!;
    const dx: number = blockCellCenter(cx) - state.position[0];
    const dz: number = blockCellCenter(cz) - state.position[2];
    if (Math.hypot(dx, dz) < 0.2) {
      next++;
      continue;
    }
    const { sprinting: _sprinting, crouching: _crouching, ...moved } = stepPlayerMovement(
      parkourInput({ cameraYaw: headingTowards(dx, dz) }),
      state,
      { world, body, maxStamina: SPRINT_STAMINA_BASE_MAX },
    );
    state = moved as typeof state;
    for (const block of blocks) {
      const depth: number = blockOverlapDepth(state.position, body, block);
      if (depth > PARKOUR_OVERLAP_TOLERANCE) {
        violations.push(`step ${step}: ${depth.toFixed(3)} into ${block.block_type} at ${block.position}`);
      }
    }
  }
  // Let the body come to rest where it stopped
  for (let step = 0; step < 60; step++) {
    const { sprinting: _sprinting, crouching: _crouching, ...moved } = stepPlayerMovement(
      parkourInput({ moveForward: false }),
      state,
      { world, body, maxStamina: SPRINT_STAMINA_BASE_MAX },
    );
    state = moved as typeof state;
  }
  return { arrived: next >= path.length, feet_y: state.position[1], violations };
}
