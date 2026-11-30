import { describe, expect, it } from "bun:test";
import { createWorldCollision } from "@/Blocks/block-collision";
import { createHeightfieldTerrain } from "@/Terrain/heightfield";
import type { ClientControlsInput } from "@/ClientControlsInput";
import { updatePlayerPosition, DEFAULT_PLAYER_COLLISION_BODY } from "../updatePlayerPosition";
import { JUMP_FORCE, WALK_SPEED } from "../PlayerMovementTuning";
import {
  BREATH_MAX_SECONDS,
  BREATH_REFILL_SECONDS,
  DROWNING_HIT_INTERVAL_SECONDS,
  bodySubmersion,
  isHeadUnderWater,
  stepBreath,
  waterJumpMultiplier,
  waterSpeedMultiplier,
} from ".";
import type { IWorldCollision } from "../collision/WorldCollision";

/** A 40 × 40 world of flat ground at `floor` under water at 0. */
function pool(floor: number, frozen: boolean = false): IWorldCollision {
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
        water: { level: 0, frozen },
      }),
    ),
  );
  return createWorldCollision(tiles, [], 20);
}

/** The same 40 × 40 world with no water at all. */
function dryGround(floor: number): IWorldCollision {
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
        water: null,
      }),
    ),
  );
  return createWorldCollision(tiles, [], 20);
}

function input(overrides: Partial<ClientControlsInput> = {}): ClientControlsInput {
  return {
    moveForward: false,
    moveBackward: false,
    moveLeft: false,
    moveRight: false,
    jump: false,
    sprint: false,
    crouch: false,
    cameraYaw: Math.PI,
    ...overrides,
  } as ClientControlsInput;
}

function run(
  world: IWorldCollision,
  start: [number, number, number],
  steps: number,
  controls: ClientControlsInput | null,
): { position: [number, number, number]; peak: number; slowest_fall: number } {
  let position = start;
  let velocity: [number, number, number] = [0, 0, 0];
  let peak = start[1];
  let slowest_fall = 0;
  for (let i = 0; i < steps; i++) {
    [position, velocity] = updatePlayerPosition(controls, position, velocity, world);
    peak = Math.max(peak, position[1]);
    slowest_fall = Math.min(slowest_fall, velocity[1]);
  }
  return { position, peak, slowest_fall };
}

const HEIGHT = DEFAULT_PLAYER_COLLISION_BODY.height;

describe("water movement", () => {
  it("measures how much of a body stands under the water", () => {
    const world = pool(-3);
    expect(bodySubmersion(world, 0, 0, -3, HEIGHT)).toBe(1);
    expect(bodySubmersion(world, 0, 0, -HEIGHT / 2, HEIGHT)).toBeCloseTo(0.5, 9);
    expect(bodySubmersion(world, 0, 0, 0.5, HEIGHT)).toBe(0);
    expect(bodySubmersion(pool(-3, true), 0, 0, -3, HEIGHT)).toBe(0); // ice: no open water
    expect(bodySubmersion(createWorldCollision([], [], 20), 0, 0, -3, HEIGHT)).toBe(0);
  });

  it("slows a body wading in and weakens its jump only once it is deep", () => {
    expect(waterSpeedMultiplier(0)).toBe(1);
    expect(waterSpeedMultiplier(1)).toBeCloseTo(0.45, 9);
    expect(waterJumpMultiplier(0.15)).toBe(1);
    expect(waterJumpMultiplier(1)).toBeLessThan(0.5);
  });

  it("walks through the shallows slower than on dry land", () => {
    const forward = input({ moveForward: true });
    const dry = run(pool(1), [0, 1, 10], 120, forward);
    const shallow = run(pool(-0.6), [0, -0.6, 10], 120, forward);
    const dryDistance = 10 - dry.position[2];
    const wetDistance = 10 - shallow.position[2];
    expect(dryDistance).toBeGreaterThan(WALK_SPEED * 1.5);
    expect(wetDistance).toBeLessThan(dryDistance * 0.85);
    expect(wetDistance).toBeGreaterThan(dryDistance * 0.5);
  });

  it("slows a body dropping into water too shallow to swim in", () => {
    // Waist deep: the body wades on the bottom, but the water drags its fall
    const wet = run(pool(-1.2), [0, 2, 0], 90, null);
    const dry = run(dryGround(-1.2), [0, 2, 0], 90, null);
    expect(wet.position[1]).toBeCloseTo(-1.2, 6);
    expect(dry.position[1]).toBeCloseTo(-1.2, 6);
    expect(wet.slowest_fall).toBeGreaterThan(dry.slowest_fall);
  });

  it("weakens a jump only once the water is deep", () => {
    // A wading jump still clears about as much as a dry one
    const shallow = run(pool(-0.3), [0, -0.3, 0], 60, input({ jump: true }));
    const dry = run(pool(1), [0, 1, 0], 60, input({ jump: true }));
    expect(shallow.peak + 0.3).toBeGreaterThan((dry.peak - 1) * 0.8);
    expect(dry.peak - 1).toBeCloseTo((JUMP_FORCE * JUMP_FORCE) / (2 * 25), 0);
    // Chest deep (too shallow to swim in), much less
    const deep = run(pool(-1.6), [0, -1.6, 0], 60, input({ jump: true }));
    expect(deep.peak + 1.6).toBeLessThan((dry.peak - 1) * 0.8);
  });
});

describe("breath", () => {
  it("knows when a head is under the water", () => {
    const world = pool(-5);
    expect(isHeadUnderWater(world, [0, -5, 0], 1.5)).toBe(true);
    expect(isHeadUnderWater(world, [0, -1, 0], 1.5)).toBe(false);
    expect(isHeadUnderWater(pool(-5, true), [0, -5, 0], 1.5)).toBe(false);
  });

  it("runs out under water, then drowns a hit at a time", () => {
    let state: { breath?: number; drowning_seconds?: number } = {};
    let hits = 0;
    let seconds = 0;
    const dt = 1 / 40;
    while (hits === 0 && seconds < 60) {
      const step = stepBreath(state, true, dt);
      state = { breath: step.breath, drowning_seconds: step.drowning_seconds };
      hits += step.hits;
      seconds += dt;
    }
    expect(seconds).toBeCloseTo(BREATH_MAX_SECONDS + DROWNING_HIT_INTERVAL_SECONDS, 1);
    for (let i = 0; i < 40 * 3; i++) {
      const step = stepBreath(state, true, dt);
      state = { breath: step.breath, drowning_seconds: step.drowning_seconds };
      hits += step.hits;
    }
    expect(hits).toBe(4);
  });

  it("refills once the head is above water", () => {
    let step = stepBreath({ breath: 0, drowning_seconds: 0.5 }, false, BREATH_REFILL_SECONDS / 2);
    expect(step.breath).toBeCloseTo(BREATH_MAX_SECONDS / 2, 9);
    expect(step.drowning_seconds).toBeUndefined();
    step = stepBreath({ breath: step.breath }, false, BREATH_REFILL_SECONDS);
    expect(step.breath).toBeUndefined(); // full again
    expect(stepBreath({}, false, 1)).toEqual({ breath: undefined, drowning_seconds: undefined, hits: 0 });
  });
});
