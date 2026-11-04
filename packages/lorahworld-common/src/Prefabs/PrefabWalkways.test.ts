// PrefabWalkways.test.ts
//
// The village prefabs are walked through the way a player walks: a body as
// tall as the default character, stepped by the same `stepPlayerMovement`
// the server simulates with, steered from cell to cell — in at each door,
// up the stone house's and the brick house's flights, behind the tavern's
// bar, round the watchtower's spiral, up the chapel's aisle and the
// gazebo's stairs, and into the market stall and the apiary — and
// checked never to pass into a block on the way, nor to need a jump.

import { describe, expect, test } from "bun:test";
import { blockCellCenter, type WorldBlockDefinition } from "@/Blocks/Block";
import { createWorldCollision } from "@/Blocks/block-collision";
import type { TerrainDefinition } from "@/Terrain";
import { fullSprintStamina, SPRINT_STAMINA_BASE_MAX, stepPlayerMovement } from "@/physics";
import { getPlayerCollisionBody } from "@/player/character-metrics";
import { blockOverlapDepth, headingTowards, parkourInput, PARKOUR_OVERLAP_TOLERANCE } from "@/tests/parkour-runner";
import { getPrefabDefinition, type PrefabId } from "@/Prefabs";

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
type TCell = readonly [dx: number, dz: number];

interface IWalk {
  /** Whether the body reached the last cell. */
  arrived: boolean;
  /** Where its feet were at the end. */
  feet_y: number;
  /** Steps on which it passed into a block. */
  violations: string[];
}

/** Steer a body from `path[0]` through each next cell's middle in turn, never jumping. */
function walk(prefab_id: PrefabId, path: readonly TCell[], max_steps = 4000): IWalk {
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

describe("walking into the village's buildings", () => {
  test.each([
    // Up the step and through the door onto the floor, a block up
    ["cottage", [[0, 8], [0, 5], [0, 4], [0, 1]]],
    ["log_cabin", [[0, 7], [0, 4], [0, 3], [0, 0]]],
    ["stone_house", [[0, 7], [0, 4], [0, 3], [0, 1]]],
    ["barn", [[0, 9], [0, 6], [0, 5], [0, 0]]],
    ["watchtower", [[0, 6], [0, 3], [0, 2], [0, 1]]],
    ["thatched_cottage", [[0, 7], [0, 4], [0, 3], [0, 1]]],
    ["brick_house", [[0, 7], [0, 5], [0, 4], [0, 1]]],
    ["tavern", [[0, 8], [0, 5], [0, 4], [0, 1]]],
  ] as const)("%s: in at the door, without a jump or a crouch", (prefab_id, path) => {
    const { arrived, feet_y, violations } = walk(prefab_id, path);
    expect(arrived).toBeTrue();
    expect(feet_y).toBe(1);
    expect(violations).toEqual([]);
  });

  test("the barn: in at the great doors and out at the back", () => {
    const { arrived, feet_y, violations } = walk("barn", [[0, 9], [0, 0], [0, -5], [0, -8]]);
    expect(arrived).toBeTrue();
    expect(feet_y).toBe(0);
    expect(violations).toEqual([]);
  });

  test("the stone house: up the flight along the north wall to the upper floor", () => {
    const { arrived, feet_y, violations } = walk("stone_house", [
      [0, 7],
      [0, 3],
      [0, 0],
      [3, 0],
      [3, -1],
      // The flight, climbed westwards, and off it onto the upper floor
      [2, -1],
      [1, -1],
      [0, -1],
      [-1, -1],
      [-2, -1],
    ]);
    expect(arrived).toBeTrue();
    expect(feet_y).toBe(5);
    expect(violations).toEqual([]);
  });

  test("the brick house: past the table, up the flight along the west wall to the study", () => {
    const { arrived, feet_y, violations } = walk("brick_house", [
      [0, 7],
      [0, 5],
      [0, 4],
      [0, 2],
      [-2, 2],
      // The flight, climbed northwards, and off it onto the landing
      [-2, 1],
      [-2, 0],
      [-2, -1],
      [-2, -2],
      [-2, -3],
      // ...round the railing into the study
      [0, -3],
      [1, -1],
    ]);
    expect(arrived).toBeTrue();
    expect(feet_y).toBe(5);
    expect(violations).toEqual([]);
  });

  test("the tavern: in at the door and over to the bar", () => {
    const { arrived, feet_y, violations } = walk("tavern", [
      [0, 8],
      [0, 4],
      [0, -3],
      [3, -3],
      [4, -2],
      [4, 2],
    ]);
    expect(arrived).toBeTrue();
    expect(feet_y).toBe(1);
    expect(violations).toEqual([]);
  });

  test.each([
    // Up the step, under the lowest sail and in at the door
    ["windmill", [[0, 7], [0, 3], [0, 2], [0, 0]], 1],
    // Up the step and the aisle between the pews to the altar
    ["chapel", [[0, 8], [0, 6], [0, 5], [0, -3]], 1],
    // Up the south stair onto the floor, to the chair at the table
    ["gazebo", [[0, 5], [0, 3], [0, 2], [0, 1]], 1],
    // In at the side, under the awning, to the chest
    ["market_stall", [[-4, 0], [-2, 0], [0, 0], [0, -1]], 0],
    // In at the gate, between the flowers to the hives
    ["apiary", [[0, 6], [0, 3], [0, 1], [0, -1]], 0],
    // Under the rose arch and in past the picnic to the tea table
    ["cottage_garden", [[0, 6], [0, 3], [0, 2], [0, 0], [0, -1]], 0],
  ] as const)("%s: in without a jump or a crouch", (prefab_id, path, floor_y) => {
    const { arrived, feet_y, violations } = walk(prefab_id, path);
    expect(arrived).toBeTrue();
    expect(feet_y).toBe(floor_y);
    expect(violations).toEqual([]);
  });

  test("the gazebo: up any of its four stairs", () => {
    for (const path of [
      [[0, -5], [0, -3], [0, -2], [0, -1]],
      [[5, 0], [3, 0], [2, 0], [1, 0]],
      [[-5, 0], [-3, 0], [-2, 0], [-1, 0]],
    ] as const) {
      const { arrived, feet_y, violations } = walk("gazebo", path);
      expect(arrived).toBeTrue();
      expect(feet_y).toBe(1);
      expect(violations).toEqual([]);
    }
  });

  test("the watchtower: round the spiral, eight steps, up onto the lookout", () => {
    const { arrived, feet_y, violations } = walk("watchtower", [
      [0, 6],
      [0, 3],
      [0, 1],
      [-1, 1],
      [-1, 0],
      // The spiral, from the first stair in the north-west corner
      [-1, -1],
      [0, -1],
      [1, -1],
      [1, 0],
      [1, 1],
      [0, 1],
      [-1, 1],
      [-1, 0],
      // ...off the last onto the platform
      [-1, -1],
      [0, -1],
    ]);
    expect(arrived).toBeTrue();
    expect(feet_y).toBe(9);
    expect(violations).toEqual([]);
  });
});
