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
import { walkPrefab as walk } from "@/tests/prefab-walker";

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
