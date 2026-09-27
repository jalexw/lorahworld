import { describe, it, expect } from "bun:test";
import { updatePlayerPosition } from "./updatePlayerPosition";
import { PhysicsEngine } from "./PhysicsEngine";
import { PHYSICS_FIXED_TIMESTEP } from "./PhysicsTimestep";
import {
  DEFAULT_AIR_FRICTION,
  DEFAULT_GROUND_FRICTION,
  MAX_MOVEMENT_FRICTION,
  createMovementFrictionCoefficientSchema,
  movementFrictionRetentionPerStep,
  sanitizeMovementFrictionCoefficient,
} from "./MovementFriction";
import { WALK_SPEED } from "./PlayerMovementTuning";
import type { ClientControlsInput } from "@/ClientControlsInput";
import { z } from "zod";

const DEFAULT_GROUND_RETENTION: number =
  1 - DEFAULT_GROUND_FRICTION * PHYSICS_FIXED_TIMESTEP;
const DEFAULT_AIR_RETENTION: number =
  1 - DEFAULT_AIR_FRICTION * PHYSICS_FIXED_TIMESTEP;

const uid: string = crypto.randomUUID();

function makeInput(
  overrides: Partial<ClientControlsInput> = {},
): ClientControlsInput {
  return {
    type: "input",
    moveForward: true,
    moveBackward: false,
    moveLeft: false,
    moveRight: false,
    jump: false,
    crouch: false,
    sprint: false,
    timestamp: Date.now(),
    uid,
    socket_id: "sock1",
    sequence: 0,
    cameraYaw: Math.PI,
    ...overrides,
  };
}

const NO_INPUT: ClientControlsInput = makeInput({ moveForward: false });

/** Horizontal speed after `steps` fixed steps from a standing start. */
function speedAfter(
  steps: number,
  input: ClientControlsInput,
  friction: Parameters<typeof updatePlayerPosition>[5],
  start: [number, number, number] = [0, 0, 0],
): number {
  let position: [number, number, number] = [0, 0, 0];
  let velocity: [number, number, number] = start;
  for (let step = 0; step < steps; step++) {
    [position, velocity] = updatePlayerPosition(
      input,
      position,
      velocity,
      undefined,
      1,
      friction,
    );
  }
  return Math.hypot(velocity[0], velocity[2]);
}

describe("movementFrictionRetentionPerStep", () => {
  it("reproduces Minecraft's footing and air drag at the defaults", () => {
    // Minecraft keeps 0.546 (0.6 slipperiness * 0.91) of the velocity per
    // 1/20 s tick on normal ground and 0.91 in the air; per 1/60 s step
    // that is the cube root of each
    expect(movementFrictionRetentionPerStep(DEFAULT_GROUND_FRICTION)).toBeCloseTo(
      Math.cbrt(0.546),
      2,
    );
    expect(movementFrictionRetentionPerStep(DEFAULT_AIR_FRICTION)).toBeCloseTo(
      Math.cbrt(0.91),
      2,
    );
  });

  it("keeps the whole velocity at zero friction and none at the maximum", () => {
    expect(movementFrictionRetentionPerStep(0)).toBe(1);
    expect(movementFrictionRetentionPerStep(MAX_MOVEMENT_FRICTION)).toBe(0);
  });

  it("scales the coefficient by the player's multiplier and clamps to [0, 1]", () => {
    expect(movementFrictionRetentionPerStep(DEFAULT_GROUND_FRICTION, 0)).toBe(1);
    expect(movementFrictionRetentionPerStep(DEFAULT_GROUND_FRICTION, 0.5)).toBeCloseTo(
      1 - (DEFAULT_GROUND_FRICTION / 2) * PHYSICS_FIXED_TIMESTEP,
      10,
    );
    expect(movementFrictionRetentionPerStep(DEFAULT_GROUND_FRICTION, 1000)).toBe(0);
  });

  it("treats a non-finite or negative multiplier as neutral", () => {
    for (const bad of [Number.NaN, -1, Number.POSITIVE_INFINITY]) {
      expect(movementFrictionRetentionPerStep(DEFAULT_GROUND_FRICTION, bad)).toBeCloseTo(
        DEFAULT_GROUND_RETENTION,
        10,
      );
    }
  });

  it("uses the fixed physics timestep by default", () => {
    expect(movementFrictionRetentionPerStep(DEFAULT_GROUND_FRICTION)).toBeCloseTo(
      1 - DEFAULT_GROUND_FRICTION * PHYSICS_FIXED_TIMESTEP,
      10,
    );
  });
});

describe("sanitizeMovementFrictionCoefficient", () => {
  it("passes valid coefficients through and clamps to the maximum", () => {
    expect(sanitizeMovementFrictionCoefficient(3, 6)).toBe(3);
    expect(sanitizeMovementFrictionCoefficient(0, 6)).toBe(0);
    expect(sanitizeMovementFrictionCoefficient(1e9, 6)).toBe(MAX_MOVEMENT_FRICTION);
  });

  it("falls back for anything that is not a finite non-negative number", () => {
    for (const bad of [Number.NaN, -0.1, Number.POSITIVE_INFINITY, "6", null, undefined]) {
      expect(sanitizeMovementFrictionCoefficient(bad, 6)).toBe(6);
    }
  });
});

describe("createMovementFrictionCoefficientSchema", () => {
  const schema = createMovementFrictionCoefficientSchema(z);

  it("accepts the shipped defaults, zero, and the maximum", () => {
    for (const ok of [0, DEFAULT_AIR_FRICTION, DEFAULT_GROUND_FRICTION, MAX_MOVEMENT_FRICTION]) {
      expect(schema.safeParse(ok).success).toBeTrue();
    }
  });

  it("refuses negative, non-finite, and over-maximum coefficients", () => {
    for (const bad of [-1, Number.NaN, Number.POSITIVE_INFINITY, MAX_MOVEMENT_FRICTION + 1]) {
      expect(schema.safeParse(bad).success).toBeFalse();
    }
  });
});

describe("updatePlayerPosition with world friction", () => {
  it("moves exactly as before when no friction is given", () => {
    const withDefaults = speedAfter(240, makeInput(), undefined);
    const explicitDefaults = speedAfter(240, makeInput(), {
      ground_friction: DEFAULT_GROUND_FRICTION,
      air_friction: DEFAULT_AIR_FRICTION,
      multiplier: 1,
    });
    expect(explicitDefaults).toBeCloseTo(withDefaults, 10);
  });

  it("settles at the same top speed under any ground friction", () => {
    // Friction is footing, not a speed limit: the movement push is sized
    // against it so a player walks at WALK_SPEED on ice and on dirt alike
    for (const ground_friction of [2, DEFAULT_GROUND_FRICTION, 20]) {
      expect(speedAfter(600, makeInput(), { ground_friction })).toBeCloseTo(
        WALK_SPEED,
        3,
      );
    }
  });

  it("gets up to speed sooner under more ground friction", () => {
    const slippery = speedAfter(3, makeInput(), { ground_friction: 2 });
    const normal = speedAfter(3, makeInput(), { ground_friction: DEFAULT_GROUND_FRICTION });
    const sticky = speedAfter(3, makeInput(), { ground_friction: 20 });
    expect(sticky).toBeGreaterThan(normal);
    expect(normal).toBeGreaterThan(slippery);
  });

  it("stops a running player dead in one step at the maximum friction", () => {
    const [, velocity] = updatePlayerPosition(
      NO_INPUT,
      [0, 0, 0],
      [7, 0, 0],
      undefined,
      1,
      { ground_friction: MAX_MOVEMENT_FRICTION },
    );
    expect(velocity[0]).toBe(0);
    expect(velocity[2]).toBe(0);
  });

  it("uses the air friction while airborne", () => {
    // Held high above the (flat, y=0) ground the player is airborne for the
    // whole run and only the air coefficient can slow them down
    const sky = (air_friction: number): number => {
      let position: [number, number, number] = [0, 50, 0];
      let velocity: [number, number, number] = [7, 0, 0];
      for (let step = 0; step < 30; step++) {
        [position, velocity] = updatePlayerPosition(
          NO_INPUT,
          position,
          velocity,
          undefined,
          1,
          { ground_friction: MAX_MOVEMENT_FRICTION, air_friction },
        );
      }
      return velocity[0];
    };
    expect(sky(0)).toBeCloseTo(7, 10);
    expect(sky(DEFAULT_AIR_FRICTION)).toBeCloseTo(
      7 * Math.pow(DEFAULT_AIR_RETENTION, 30),
      6,
    );
    expect(sky(30)).toBeLessThan(sky(DEFAULT_AIR_FRICTION));
  });

  it("makes a player with a zero multiplier frictionless on the ground", () => {
    // Coasting with no input: normally friction plus the stop threshold
    // halts the player; frictionless they keep every bit of speed
    const coasting = (multiplier: number): number =>
      speedAfter(120, NO_INPUT, { multiplier }, [7, 0, 0]);
    expect(coasting(1)).toBe(0);
    expect(coasting(0)).toBeCloseTo(7, 10);
  });

  it("lets a frictionless player accelerate without bound while pushing", () => {
    const after60 = speedAfter(60, makeInput(), { multiplier: 0 });
    const after120 = speedAfter(120, makeInput(), { multiplier: 0 });
    expect(after120).toBeGreaterThan(after60 * 1.9);
  });

  it("treats a non-finite coefficient as the default", () => {
    const nan = speedAfter(240, makeInput(), { ground_friction: Number.NaN });
    const normal = speedAfter(240, makeInput(), {});
    expect(nan).toBeCloseTo(normal, 10);
  });
});

describe("PhysicsEngine friction", () => {
  it("starts at the default world friction with a neutral multiplier per player", () => {
    const engine = new PhysicsEngine();
    expect(engine.getMovementFriction()).toEqual({
      ground_friction: DEFAULT_GROUND_FRICTION,
      air_friction: DEFAULT_AIR_FRICTION,
    });
    engine.addPlayer(uid, [0, 0, 0], [0, 0, 0]);
    expect(engine.getPlayerFrictionMultiplier(uid)).toBe(1);
  });

  it("sanitizes the world friction it is given", () => {
    const engine = new PhysicsEngine();
    engine.setMovementFriction({ ground_friction: -5, air_friction: 1e9 });
    expect(engine.getMovementFriction()).toEqual({
      ground_friction: DEFAULT_GROUND_FRICTION,
      air_friction: MAX_MOVEMENT_FRICTION,
    });
  });

  it("predicts with the world friction and the player's multiplier", () => {
    const run = (friction: number, multiplier: number, seconds: number = 2): number => {
      const engine = new PhysicsEngine();
      engine.setMovementFriction({ ground_friction: friction, air_friction: DEFAULT_AIR_FRICTION });
      engine.addPlayer(uid, [0, 0, 0], [0, 0, 0]);
      engine.setPlayerFrictionMultiplier(uid, multiplier);
      engine.setPlayerInput(uid, makeInput());
      engine.step(seconds); // 60 fixed steps per second
      const [vx, , vz] = engine.getVelocity(uid);
      return Math.hypot(vx, vz);
    };
    const direct = speedAfter(120, makeInput(), { ground_friction: 22, multiplier: 0.5 });
    expect(run(22, 0.5)).toBeCloseTo(direct, 10);
    expect(run(22, 0.5)).toBeCloseTo(run(DEFAULT_GROUND_FRICTION, 1), 10);
    // Twice the friction reaches the same top speed, only sooner
    expect(run(22, 1)).toBeCloseTo(run(DEFAULT_GROUND_FRICTION, 1), 3);
    const fewSteps: number = 3 * PHYSICS_FIXED_TIMESTEP;
    expect(run(22, 1, fewSteps)).toBeGreaterThan(run(DEFAULT_GROUND_FRICTION, 1, fewSteps));
  });

  it("ignores a bad multiplier and keeps the neutral one", () => {
    const engine = new PhysicsEngine();
    engine.addPlayer(uid, [0, 0, 0], [0, 0, 0]);
    engine.setPlayerFrictionMultiplier(uid, Number.NaN);
    expect(engine.getPlayerFrictionMultiplier(uid)).toBe(1);
    engine.setPlayerFrictionMultiplier(uid, -2);
    expect(engine.getPlayerFrictionMultiplier(uid)).toBe(1);
  });
});
