import { describe, expect, test } from "bun:test";
import { createWorldBlock, type BlockCellPosition } from "@/Blocks/Block";
import { createWorldCollision } from "@/Blocks/block-collision";
import type { TerrainDefinition } from "@/Terrain";
import { updatePlayerPosition } from "../updatePlayerPosition";
import {
  CONTACT_SKIN,
  FLAT_WORLD_COLLISION,
  PLAYER_COLLISION_RADIUS,
  bodyCeilingHeight,
  bodyClearHeight,
  bodySupportHeight,
  isBodyObstructed,
  overlappedBlockCells,
  resolvePlayerCrouch,
  sweepBodyAlongAxis,
  type IPlayerCollisionBody,
  type IWorldCollision,
} from "./index";
import { parkourInput } from "@/tests/parkour-runner";

const BODY: IPlayerCollisionBody = {
  radius: PLAYER_COLLISION_RADIUS,
  height: 2.9,
  crouch_height: 2.6,
};
const r = PLAYER_COLLISION_RADIUS;

const GROUND: TerrainDefinition = {
  type: "terrain",
  terrain_type: "GRASS",
  geometry_type: "flat",
  id: "11111111-1111-4111-8111-111111111111",
  width: 200,
  length: 200,
  origin: [-100, 0, -100],
};

function worldOf(cells: readonly BlockCellPosition[]): IWorldCollision {
  return createWorldCollision(
    [GROUND],
    cells.map((cell) => createWorldBlock("STONE", cell)),
    10,
  );
}

/** A column of `height` stone blocks standing on the ground at (x, z). */
function column(x: number, z: number, height: number): BlockCellPosition[] {
  return Array.from({ length: height }, (_, y): BlockCellPosition => [x, y, z]);
}

/** A north-south wall `height` blocks high at lattice x. */
function wallAtX(x: number, height: number): BlockCellPosition[] {
  const cells: BlockCellPosition[] = [];
  for (let z = -5; z <= 5; z++) {
    cells.push(...column(x, z, height));
  }
  return cells;
}

const sweepContext = (collision: IWorldCollision, feet_y = 0) => ({
  collision,
  body: BODY,
  feet_y,
  overlapped: new Set<string>(),
});

describe("sweeping a body along an axis", () => {
  const world = worldOf(wallAtX(5, 2));

  test("stops flush against a wall the same distance away whatever the step", () => {
    // Starting a tenth of a block short of it, with steps from barely
    // reaching it to far past it
    for (const delta of [0.11, 0.37, 1, 4.5, 250]) {
      const sweep = sweepBodyAlongAxis(sweepContext(world), 0, 4.5, 0.5, delta);
      expect(sweep.blocked).toBe(true);
      expect(sweep.wall_line).toBe(5);
      expect(sweep.position).toBeCloseTo(5 - r - CONTACT_SKIN, 12);
    }
  });

  test("a body resting flush against the wall stays put rather than creeping in", () => {
    const flush = 5 - r - CONTACT_SKIN;
    const sweep = sweepBodyAlongAxis(sweepContext(world), 0, flush, 0.5, 0.1);
    expect(sweep.blocked).toBe(true);
    expect(sweep.position).toBeCloseTo(flush, 12);
    // ...and is free to walk back away from it
    expect(sweepBodyAlongAxis(sweepContext(world), 0, flush, 0.5, -0.1).blocked).toBe(false);
  });

  test("walls on negative lattice lines stop a body moving the other way just the same", () => {
    const west = worldOf(wallAtX(-7, 2));
    const sweep = sweepBodyAlongAxis(sweepContext(west), 0, 0, 0.5, -20);
    expect(sweep.wall_line).toBe(-6);
    expect(sweep.position).toBeCloseTo(-6 + r + CONTACT_SKIN, 12);
  });

  test("a wall the feet can step up onto is no wall", () => {
    // Feet at 0.5 (say, up a ramp): a block topping out at 1 is a step
    expect(sweepBodyAlongAxis(sweepContext(worldOf(wallAtX(5, 1)), 0.5), 0, 2, 0.5, 5).blocked).toBe(false);
  });
});

describe("a body moving through the world", () => {
  test("never tunnels through a one-block wall, however fast", () => {
    const world = worldOf(wallAtX(5, 3));
    for (const speed of [30, 120, 600, 6000]) {
      const [position, velocity] = updatePlayerPosition(
        null,
        [4.5, 0, 0.5],
        [speed, 0, 0],
        world,
        1,
        { multiplier: 0 }, // frictionless: nothing bleeds the speed away
        BODY,
      );
      expect(position[0] + r).toBeLessThanOrEqual(5);
      expect(velocity[0]).toBe(0);
    }
  });

  test("a fast fall lands on the first floor it passes", () => {
    const world = worldOf(column(0, 0, 4));
    let position: [number, number, number] = [0.5, 60, 0.5];
    let velocity: [number, number, number] = [0, -80, 0];
    for (let step = 0; step < 120; step++) {
      [position, velocity] = updatePlayerPosition(null, position, velocity, world, 1, {}, BODY);
    }
    expect(position[1]).toBe(4);
  });

  test("a block placed high over a player's head no longer lifts them onto it", () => {
    const world = worldOf([[0, 5, 0]]);
    const [position] = updatePlayerPosition(null, [0.5, 0, 0.5], [0, 0, 0], world, 1, {}, BODY);
    expect(position[1]).toBe(0);
  });

  test("stands on a ledge for as long as any of the footprint is over it", () => {
    const world = worldOf(column(0, 0, 1));
    expect(bodySupportHeight(world, 1 + r - 0.01, 0.5, 1, r)).toBe(1);
    expect(bodySupportHeight(world, 1 + r + 0.01, 0.5, 1, r)).toBe(0);
  });

  test("a head at rest against a ceiling cannot rise at all", () => {
    const world = worldOf([[0, 3, 0]]);
    const head = 3; // feet at 0.1 with a 2.9-tall body
    expect(bodyCeilingHeight(world, 0.5, 0.5, head, head + 0.2, r)).toBe(3);
  });

  test("the flat world is just ground at height 0", () => {
    expect(bodySupportHeight(FLAT_WORLD_COLLISION, 123.4, -5, 0.2, r)).toBe(0);
    expect(isBodyObstructed(FLAT_WORLD_COLLISION, 123.4, -5, 0, BODY)).toBe(false);
  });
});

describe("a body caught inside blocks", () => {
  // A block streamed in (or generated) around a standing body
  const world = worldOf([[0, 1, 0], [1, 1, 0]]);
  const inside: [number, number, number] = [0.9, 0, 0.5];

  test("knows which blocks it is already inside", () => {
    const [x, y, z] = inside;
    expect([...overlappedBlockCells(world, x, z, y, BODY)].sort()).toEqual([
      "0,1,0",
      "1,1,0",
    ]);
  });

  test("can walk out of them, but not deeper into others", () => {
    const walkSouth = parkourInput({ cameraYaw: Math.atan2(0, 1) });
    let position: [number, number, number] = [...inside];
    let velocity: [number, number, number] = [0, 0, 0];
    for (let step = 0; step < 60; step++) {
      [position, velocity] = updatePlayerPosition(walkSouth, position, velocity, world, 1, {}, BODY);
    }
    expect(position[2]).toBeGreaterThan(2);
    expect(position[1]).toBe(0);
  });

  test("is stood on top of them when put there (a spawn), never inside", () => {
    expect(bodyClearHeight(world, 0.9, 0.5, 0, BODY)).toBe(2);
    // Two stacked obstructions climb in turn
    const stacked = worldOf([[0, 1, 0], [0, 4, 0]]);
    expect(bodyClearHeight(stacked, 0.5, 0.5, 0, BODY)).toBe(5);
    // Room enough underneath: stays on the floor
    expect(bodyClearHeight(worldOf([[0, 3, 0]]), 0.5, 0.5, 0, BODY)).toBe(0);
  });
});

describe("crouching under a ceiling", () => {
  // Ground at -0.7 under a block spanning [2, 3): 2.7 of headroom, over the
  // crouched body (2.6) but under the standing one (2.9)
  const roofed = createWorldCollision(
    [{ ...GROUND, origin: [-100, -0.7, -100] }],
    [createWorldBlock("STONE", [0, 2, 0])],
    10,
  );

  test("holding crouch always crouches", () => {
    expect(resolvePlayerCrouch(FLAT_WORLD_COLLISION, [0.5, 0, 0.5], BODY, true)).toBe(true);
  });

  test("in the open, letting go of crouch stands up", () => {
    expect(resolvePlayerCrouch(FLAT_WORLD_COLLISION, [0.5, 0, 0.5], BODY, false)).toBe(false);
  });

  test("under a ceiling lower than the body stands, letting go keeps it crouched", () => {
    expect(resolvePlayerCrouch(roofed, [0.5, -0.7, 0.5], BODY, false)).toBe(true);
    // Just clear of the roof's column, the body stands again
    expect(resolvePlayerCrouch(roofed, [1 + r + 0.01, -0.7, 0.5], BODY, false)).toBe(false);
  });

  test("a crouched body moves as the shorter box: under the roof, never into it", () => {
    let position: [number, number, number] = [-1, -0.7, 0.5];
    let velocity: [number, number, number] = [0, 0, 0];
    const creepEast = parkourInput({ crouch: true });
    for (let step = 0; step < 120; step++) {
      [position, velocity] = updatePlayerPosition(creepEast, position, velocity, roofed, 1, {}, BODY);
    }
    expect(position[0]).toBeGreaterThan(1.5); // passed under it
    // Standing up, the same walk stops at the roof's edge
    position = [-1, -0.7, 0.5];
    velocity = [0, 0, 0];
    for (let step = 0; step < 120; step++) {
      [position, velocity] = updatePlayerPosition(parkourInput(), position, velocity, roofed, 1, {}, BODY);
    }
    expect(position[0] + r).toBeCloseTo(0 - CONTACT_SKIN, 6);
  });
});
