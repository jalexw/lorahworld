// What status effects do to movement: haste quickens, featherfall lifts
// the jump and eases the fall, water walking makes the water's surface
// ground — through the same step the server simulates and the client
// predicts with.

import { describe, expect, it } from "bun:test";
import { createWorldCollision } from "@/Blocks/block-collision";
import { createHeightfieldTerrain } from "@/Terrain/heightfield";
import type { ClientControlsInput } from "@/ClientControlsInput";
import { resolvePlayerMovementEffects } from "@/StatusEffects/movement-effects";
import { stepPlayerMovement } from "./stepPlayerMovement";
import { fullSprintStamina, SPRINT_STAMINA_BASE_MAX } from "./SprintStamina";
import { PhysicsEngine } from "./PhysicsEngine";
import {
  NEUTRAL_PLAYER_MOVEMENT_EFFECTS,
  sanitizePlayerMovementEffects,
  type IPlayerMovementEffects,
} from "./PlayerMovementEffects";
import { terrainOnlyWorldCollision, type IWorldCollision } from "./collision/WorldCollision";
import { waterWalkingCollision } from "./water/water-walking";
import { SWIM_FLOAT_SUBMERSION } from "./water/swimming";
import { DEFAULT_PLAYER_COLLISION_BODY } from "./updatePlayerPosition";

/** A 40 × 40 world of flat ground at `floor` under water at 0. */
function pool(floor: number): IWorldCollision {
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

interface IRun {
  position: [number, number, number];
  peak: number;
  airborne_steps: number;
}

function run(
  world: IWorldCollision | null,
  start: [number, number, number],
  steps: number,
  controls: (step: number) => ClientControlsInput | null,
  effects: IPlayerMovementEffects | null,
): IRun {
  let state = {
    position: start,
    velocity: [0, 0, 0] as [number, number, number],
    stamina: fullSprintStamina(SPRINT_STAMINA_BASE_MAX),
  };
  let peak = start[1];
  let airborne_steps = 0;
  for (let i = 0; i < steps; i++) {
    const step = stepPlayerMovement(controls(i), state, {
      world,
      effects,
      maxStamina: SPRINT_STAMINA_BASE_MAX,
    });
    state = { position: step.position, velocity: step.velocity, stamina: step.stamina };
    peak = Math.max(peak, step.position[1]);
    if (step.position[1] > start[1] + 1e-6) {
      airborne_steps++;
    }
  }
  return { position: state.position, peak, airborne_steps };
}

describe("movement effects", () => {
  it("are neutral without any status effect, and sanitized off the wire", () => {
    expect(resolvePlayerMovementEffects(undefined)).toEqual({ ...NEUTRAL_PLAYER_MOVEMENT_EFFECTS });
    expect(
      sanitizePlayerMovementEffects({ speed_multiplier: Number.NaN, jump_multiplier: -1 }),
    ).toEqual({ ...NEUTRAL_PLAYER_MOVEMENT_EFFECTS });
    expect(
      resolvePlayerMovementEffects([{ effect_id: "haste", magnitude: 0.5 }]).speed_multiplier,
    ).toBeCloseTo(1.5, 9);
    expect(resolvePlayerMovementEffects([{ effect_id: "water_walking" }]).water_walking).toBe(true);
  });

  it("haste carries a walker farther in the same time", () => {
    const forward = () => input({ moveForward: true });
    const plain = run(null, [0, 0, 0], 120, forward, null);
    const hasted = run(
      null,
      [0, 0, 0],
      120,
      forward,
      resolvePlayerMovementEffects([{ effect_id: "haste", magnitude: 0.35 }]),
    );
    const distance = (r: IRun) => Math.hypot(r.position[0], r.position[2]);
    expect(distance(hasted) / distance(plain)).toBeCloseTo(1.35, 1);
  });

  it("featherfall jumps higher and keeps the player aloft longer", () => {
    const jumpOnce = (step: number) => input({ jump: step === 0 });
    const plain = run(null, [0, 0, 0], 240, jumpOnce, null);
    const feather = run(
      null,
      [0, 0, 0],
      240,
      jumpOnce,
      resolvePlayerMovementEffects([{ effect_id: "featherfall", magnitude: 0.3 }]),
    );
    expect(feather.peak).toBeGreaterThan(plain.peak * 1.5);
    expect(feather.airborne_steps).toBeGreaterThan(plain.airborne_steps * 1.5);
    // And lands again
    expect(feather.position[1]).toBeCloseTo(0, 6);
  });

  it("water walking stands a player on the water's surface — and they swim in it without", () => {
    const world = pool(-3);
    const walker = resolvePlayerMovementEffects([{ effect_id: "water_walking" }]);
    const standing = run(world, [0, 0, 0], 120, () => null, walker);
    expect(standing.position[1]).toBeCloseTo(0, 6);
    const swimming = run(world, [0, 0, 0], 600, () => null, null);
    expect(swimming.position[1]).toBeCloseTo(
      -SWIM_FLOAT_SUBMERSION * DEFAULT_PLAYER_COLLISION_BODY.height,
      3,
    );
  });

  it("water walking runs across the water as fast as on land, and lifts a swimmer to the surface", () => {
    const world = pool(-3);
    const walker = resolvePlayerMovementEffects([{ effect_id: "water_walking" }]);
    const forward = () => input({ moveForward: true });
    const across = run(world, [0, 0, 5], 120, forward, walker);
    const land = run(null, [0, 0, 5], 120, forward, null);
    expect(across.position[2]).toBeCloseTo(land.position[2], 3);
    expect(across.position[1]).toBeCloseTo(0, 6);

    const lifted = run(world, [0, -3, 0], 5, () => null, walker);
    expect(lifted.position[1]).toBeCloseTo(0, 6);
  });

  it("the wrapper leaves a dry world alone and reads through to a live one", () => {
    const dry = terrainOnlyWorldCollision(() => 0);
    expect(waterWalkingCollision(dry)).toBe(dry);
    const wet = pool(-3);
    expect(waterWalkingCollision(wet)).toBe(waterWalkingCollision(wet));
    expect(waterWalkingCollision(wet).sampleTerrainHeight(1, 1)).toBe(0);
    expect(waterWalkingCollision(wet).sampleWaterLevel).toBeUndefined();
  });

  it("the prediction engine predicts with the effects it is given", () => {
    const engine = new PhysicsEngine();
    engine.addPlayer("p", [0, 0, 0], [0, 0, 0]);
    expect(engine.getPlayerMovementEffects("p")).toEqual({ ...NEUTRAL_PLAYER_MOVEMENT_EFFECTS });
    engine.setWorldCollision(pool(-3));
    engine.setPlayerMovementEffects("p", { ...NEUTRAL_PLAYER_MOVEMENT_EFFECTS, water_walking: true });
    for (let i = 0; i < 60; i++) {
      engine.step(1 / 60);
    }
    expect(engine.getPosition("p")[1]).toBeCloseTo(0, 6);
  });
});
