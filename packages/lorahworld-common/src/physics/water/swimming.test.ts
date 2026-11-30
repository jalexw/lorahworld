import { describe, expect, it } from "bun:test";
import { createWorldBlock, type BlockCellPosition } from "@/Blocks/Block";
import { createWorldCollision } from "@/Blocks/block-collision";
import { createHeightfieldTerrain } from "@/Terrain/heightfield";
import type { ClientControlsInput } from "@/ClientControlsInput";
import { getCharacterEyeHeight } from "@/player/character-metrics";
import { DEFAULT_PLAYER_COLLISION_BODY } from "../updatePlayerPosition";
import { stepPlayerMovement } from "../stepPlayerMovement";
import { SPRINT_SPEED_MULTIPLIER, WALK_SPEED } from "../PlayerMovementTuning";
import { SPRINT_STAMINA_BASE_MAX, fullSprintStamina, type ISprintStamina } from "../SprintStamina";
import type { IWorldCollision } from "../collision/WorldCollision";
import {
  SWIM_DIVE_SPEED,
  SWIM_FLOAT_SUBMERSION,
  SWIM_SPEED_MULTIPLIER,
  SWIM_TREAD_LIFT,
  isHeadUnderWater,
  resolveSwimState,
} from ".";

const BODY = DEFAULT_PLAYER_COLLISION_BODY;
const HEIGHT = BODY.height;
const EYES = getCharacterEyeHeight(null);
/** Where the default character's feet float under water at 0. */
const FLOAT = -SWIM_FLOAT_SUBMERSION * HEIGHT;

/**
 * A 40 × 40 world of flat ground at `floor` under water at 0, with stone
 * blocks standing in it at `cells`.
 */
function pool(floor: number, cells: readonly BlockCellPosition[] = []): IWorldCollision {
  const tiles = [-20, 0].flatMap((x) =>
    [-20, 0].map((z) =>
      createHeightfieldTerrain({
        id: crypto.randomUUID(),
        terrain_type: "SAND",
        origin_x: x,
        origin_z: z,
        width: 20,
        length: 20,
        heightAt: () => floor,
        water: { level: 0, frozen: false },
      }),
    ),
  );
  return createWorldCollision(
    tiles,
    cells.map((cell) => createWorldBlock("STONE", cell)),
    20,
  );
}

/** A pier of stone east of x = 3, from the bed at `floor` up to `top`. */
function pier(floor: number, top: number): BlockCellPosition[] {
  const cells: BlockCellPosition[] = [];
  for (let x = 3; x <= 8; x++) {
    for (let z = -4; z <= 4; z++) {
      for (let y = floor; y < top; y++) {
        cells.push([x, y, z]);
      }
    }
  }
  return cells;
}

/** Facing east (+x): forward is (sin yaw, cos yaw). */
const EAST = Math.PI / 2;

function input(overrides: Partial<ClientControlsInput> = {}): ClientControlsInput {
  return {
    type: "input",
    uid: "11111111-1111-4111-8111-111111111111",
    socket_id: "socket",
    sequence: 0,
    timestamp: 0,
    moveForward: false,
    moveBackward: false,
    moveLeft: false,
    moveRight: false,
    jump: false,
    sprint: false,
    crouch: false,
    cameraYaw: EAST,
    ...overrides,
  };
}

interface IRun {
  position: [number, number, number];
  velocity: [number, number, number];
  stamina: ISprintStamina;
  lowest: number;
  highest: number;
  swimming: boolean;
  crouching: boolean;
  swim_steps: number;
}

function swim(
  world: IWorldCollision,
  start: [number, number, number],
  seconds: number,
  controls: ClientControlsInput | null,
  stamina: ISprintStamina = fullSprintStamina(SPRINT_STAMINA_BASE_MAX),
): IRun {
  let state = { position: start, velocity: [0, 0, 0] as [number, number, number], stamina };
  let lowest = start[1];
  let highest = start[1];
  let swimming = false;
  let crouching = false;
  let swim_steps = 0;
  for (let i = 0; i < Math.round(seconds * 60); i++) {
    const step = stepPlayerMovement(controls, state, {
      world,
      body: BODY,
      maxStamina: SPRINT_STAMINA_BASE_MAX,
    });
    state = { position: step.position, velocity: step.velocity, stamina: step.stamina };
    lowest = Math.min(lowest, step.position[1]);
    highest = Math.max(highest, step.position[1]);
    swimming = step.swimming;
    crouching = step.crouching;
    swim_steps += step.swimming ? 1 : 0;
  }
  return { ...state, lowest, highest, swimming, crouching, swim_steps };
}

describe("swimming", () => {
  it("swims only in water deeper than a body floats in", () => {
    const deep = pool(-6);
    expect(resolveSwimState(deep, 0, 0, FLOAT, BODY).swimming).toBe(true);
    expect(resolveSwimState(deep, 0, 0, -6, BODY).swimming).toBe(true);
    // Just dipping in from above
    expect(resolveSwimState(deep, 0, 0, -0.3, BODY).swimming).toBe(false);
    // Standing on the bottom of water up to the chest: wading
    expect(resolveSwimState(pool(-1.5), 0, 0, -1.5, BODY).swimming).toBe(false);
    // Standing on a block in deep water
    expect(resolveSwimState(pool(-6, pier(-6, -1)), 4, 0, -1, BODY).swimming).toBe(false);
  });

  it("floats up from the bottom of deep water and treads water with the eyes clear", () => {
    const run = swim(pool(-6), [0, -6, 0], 8, null);
    expect(run.position[1]).toBeCloseTo(FLOAT, 2);
    expect(run.swimming).toBe(true);
    expect(isHeadUnderWater(pool(-6), run.position, EYES)).toBe(false);
    // Afloat it stays put
    const still = swim(pool(-6), run.position, 4, null);
    expect(still.highest - still.lowest).toBeLessThan(0.01);
    expect(still.position[0]).toBeCloseTo(0, 9);
  });

  it("dives holding crouch, without crouching, and floats back up letting go", () => {
    const world = pool(-6);
    const dive = swim(world, [0, FLOAT, 0], 4, input({ crouch: true }));
    expect(dive.position[1]).toBeCloseTo(-6, 6);
    expect(dive.crouching).toBe(false);
    expect(dive.swimming).toBe(true);
    expect(isHeadUnderWater(world, dive.position, EYES)).toBe(true);
    // Diving takes about as long as the depth at the dive speed
    const quick = swim(world, [0, FLOAT, 0], (6 + FLOAT) / SWIM_DIVE_SPEED + 0.5, input({ crouch: true }));
    expect(quick.position[1]).toBeLessThan(-5.5);
    const back = swim(world, dive.position, 8, null);
    expect(back.position[1]).toBeCloseTo(FLOAT, 2);
  });

  it("kicks up from the bottom holding jump and rides higher at the surface", () => {
    const world = pool(-6);
    const rise = swim(world, [0, -6, 0], 2.5, input({ jump: true }));
    expect(rise.position[1]).toBeGreaterThan(FLOAT);
    const tread = swim(world, rise.position, 4, input({ jump: true }));
    expect(tread.position[1]).toBeCloseTo(FLOAT + SWIM_TREAD_LIFT * HEIGHT, 2);
    expect(tread.swimming).toBe(true);
    expect(tread.highest - tread.lowest).toBeLessThan(0.05);
  });

  it("is slowed by a plunge from a height, but not to the bottom", () => {
    const run = swim(pool(-8), [0, 6, 0], 8, null);
    expect(run.lowest).toBeLessThan(FLOAT - 0.5);
    expect(run.lowest).toBeGreaterThan(-8 + 0.5);
    expect(run.position[1]).toBeCloseTo(FLOAT, 2);
  });

  it("swims at a fraction of the walking speed, quicker sprinting", () => {
    const world = pool(-6);
    const stroke = swim(world, [-15, FLOAT, 0], 3, input({ moveForward: true }));
    const speed = stroke.velocity[0];
    expect(speed).toBeCloseTo(WALK_SPEED * SWIM_SPEED_MULTIPLIER, 2);
    expect(stroke.position[1]).toBeCloseTo(FLOAT, 2);
    const crawl = swim(world, [-15, FLOAT, 0], 3, input({ moveForward: true, sprint: true }));
    expect(crawl.velocity[0]).toBeCloseTo(
      WALK_SPEED * SWIM_SPEED_MULTIPLIER * SPRINT_SPEED_MULTIPLIER,
      2,
    );
    // ...paid for in stamina
    expect(crawl.stamina.stamina).toBeLessThan(SPRINT_STAMINA_BASE_MAX);
    // Diving swims along at the same pace rather than creeping
    const dive = swim(world, [-15, FLOAT, 0], 3, input({ moveForward: true, crouch: true }));
    expect(dive.velocity[0]).toBeCloseTo(WALK_SPEED * SWIM_SPEED_MULTIPLIER, 2);
  });

  it("hauls out onto a bank a block over the water, holding jump and pushing at it", () => {
    const world = pool(-6, pier(-6, 1));
    const climb = swim(world, [0, FLOAT, 0], 1.5, input({ moveForward: true, jump: true }));
    expect(climb.position[0]).toBeGreaterThan(3);
    expect(climb.highest).toBeGreaterThan(1);
    // Up on the pier, letting go of jump, it walks on along the top
    const walk = swim(world, climb.position, 1, input({ moveForward: true }));
    expect(walk.position[0]).toBeGreaterThan(5);
    expect(walk.position[1]).toBeCloseTo(1, 6);
    expect(walk.swimming).toBe(false);
    // Without jump the swimmer only bumps against it
    const bump = swim(world, [0, FLOAT, 0], 4, input({ moveForward: true }));
    expect(bump.position[0]).toBeLessThan(3);
    expect(bump.position[1]).toBeCloseTo(FLOAT, 2);
  });

  it("cannot haul out up a wall two blocks over the water", () => {
    const world = pool(-6, pier(-6, 2));
    const run = swim(world, [0, FLOAT, 0], 5, input({ moveForward: true, jump: true }));
    expect(run.position[0]).toBeLessThan(3);
    expect(run.swimming).toBe(true);
    expect(run.highest).toBeLessThan(0);
  });

  it("wades out of the deep up a sloping shore", () => {
    // The bed rises from 4 deep at x = 0 to dry land at x = 12
    const tiles = [-20, 0].flatMap((x) =>
      [-20, 0].map((z) =>
        createHeightfieldTerrain({
          id: crypto.randomUUID(),
          terrain_type: "SAND",
          origin_x: x,
          origin_z: z,
          width: 20,
          length: 20,
          heightAt: (px) => Math.min(1, Math.max(-4, -4 + (px * 5) / 12)),
          water: { level: 0, frozen: false },
        }),
      ),
    );
    const shore = createWorldCollision(tiles, [], 20);
    const run = swim(shore, [-2, FLOAT, 0], 4, input({ moveForward: true }));
    expect(run.position[0]).toBeGreaterThan(12);
    expect(run.position[0]).toBeLessThan(20);
    expect(run.position[1]).toBeCloseTo(1, 2);
    expect(run.swimming).toBe(false);
    expect(run.swim_steps).toBeGreaterThan(0);
  });
});
