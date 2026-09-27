import { describe, it, expect } from "bun:test";
import { updatePlayerPosition } from "./updatePlayerPosition";
import { PhysicsEngine } from "./PhysicsEngine";
import type { ClientControlsInput } from "@/ClientControlsInput";
import {
  createDefaultPlayerStats,
  getMovementSpeedMultiplier,
  PLAYER_STAT_BASE_VALUE,
} from "@/PlayerStats";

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

/** Runs the simulation until the player has reached their terminal speed. */
function topSpeed(input: ClientControlsInput, multiplier?: number): number {
  let position: [number, number, number] = [0, 0, 0];
  let velocity: [number, number, number] = [0, 0, 0];
  for (let step = 0; step < 240; step++) {
    [position, velocity] = updatePlayerPosition(
      input,
      position,
      velocity,
      undefined,
      multiplier,
    );
  }
  return Math.hypot(velocity[0], velocity[2]);
}

describe("updatePlayerPosition with a Speed stat", () => {
  it("runs at the base speed for the default stat block", () => {
    const baseSpeed = topSpeed(makeInput());
    const withDefaultStats = topSpeed(
      makeInput(),
      getMovementSpeedMultiplier(createDefaultPlayerStats()),
    );
    expect(withDefaultStats).toBeCloseTo(baseSpeed, 5);
  });

  it("scales top speed by the Speed stat's ratio against its base", () => {
    const baseSpeed = topSpeed(makeInput());
    const doubled = topSpeed(
      makeInput(),
      getMovementSpeedMultiplier({
        ...createDefaultPlayerStats(),
        speed: PLAYER_STAT_BASE_VALUE * 2,
      }),
    );
    const halved = topSpeed(
      makeInput(),
      getMovementSpeedMultiplier({
        ...createDefaultPlayerStats(),
        speed: PLAYER_STAT_BASE_VALUE / 2,
      }),
    );
    expect(doubled).toBeCloseTo(baseSpeed * 2, 5);
    expect(halved).toBeCloseTo(baseSpeed / 2, 5);
  });

  it("stacks with crouching", () => {
    const crouched = topSpeed(makeInput({ crouch: true }));
    const crouchedFast = topSpeed(makeInput({ crouch: true }), 2);
    expect(crouchedFast).toBeCloseTo(crouched * 2, 5);
  });

  it("treats a bad multiplier as the neutral one", () => {
    const baseSpeed = topSpeed(makeInput());
    expect(topSpeed(makeInput(), Number.NaN)).toBeCloseTo(baseSpeed, 5);
    expect(topSpeed(makeInput(), 0)).toBeCloseTo(baseSpeed, 5);
    expect(topSpeed(makeInput(), -1)).toBeCloseTo(baseSpeed, 5);
  });
});

describe("PhysicsEngine movement speed multiplier", () => {
  function engineSpeedAfter(multiplier: number | null): number {
    const engine = new PhysicsEngine();
    engine.addPlayer(uid, [0, 0, 0], [0, 0, 0]);
    if (multiplier !== null) {
      engine.setPlayerMovementSpeedMultiplier(uid, multiplier);
    }
    engine.setPlayerInput(uid, makeInput());
    engine.step(4);
    const velocity = engine.getVelocity(uid);
    return Math.hypot(velocity[0], velocity[2]);
  }

  it("defaults every player to the neutral multiplier", () => {
    const engine = new PhysicsEngine();
    engine.addPlayer(uid, [0, 0, 0], [0, 0, 0]);
    expect(engine.getPlayerMovementSpeedMultiplier(uid)).toBe(1);
    expect(engine.getPlayerMovementSpeedMultiplier("unknown")).toBe(1);
  });

  it("applies the multiplier to the stepped simulation", () => {
    const base = engineSpeedAfter(null);
    expect(engineSpeedAfter(2)).toBeCloseTo(base * 2, 5);
    expect(engineSpeedAfter(0.5)).toBeCloseTo(base / 2, 5);
  });

  it("ignores a non-positive multiplier", () => {
    const engine = new PhysicsEngine();
    engine.addPlayer(uid, [0, 0, 0], [0, 0, 0]);
    engine.setPlayerMovementSpeedMultiplier(uid, 0);
    expect(engine.getPlayerMovementSpeedMultiplier(uid)).toBe(1);
    engine.setPlayerMovementSpeedMultiplier(uid, 3);
    expect(engine.getPlayerMovementSpeedMultiplier(uid)).toBe(3);
  });
});
