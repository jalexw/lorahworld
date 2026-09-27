import { describe, it, expect } from "bun:test";
import {
  updatePlayerPosition,
  CROUCH_MOVEMENT_SPEED_MULTIPLIER,
} from "./updatePlayerPosition";
import type { ClientControlsInput } from "@/ClientControlsInput";

const uid: string = crypto.randomUUID();

function makeInput(
  overrides: Partial<ClientControlsInput> = {},
): ClientControlsInput {
  return {
    type: "input",
    moveForward: false,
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
    cameraYaw: Math.PI, // legacy world-axis heading
    ...overrides,
  };
}

/** Runs the simulation until the player has reached their terminal speed. */
function topSpeed(input: ClientControlsInput): number {
  let position: [number, number, number] = [0, 0, 0];
  let velocity: [number, number, number] = [0, 0, 0];
  for (let step = 0; step < 240; step++) {
    [position, velocity] = updatePlayerPosition(input, position, velocity);
  }
  return Math.hypot(velocity[0], velocity[2]);
}

describe("updatePlayerPosition crouching", () => {
  it("moves more slowly while crouched", () => {
    const standingSpeed = topSpeed(makeInput({ moveForward: true }));
    const crouchingSpeed = topSpeed(
      makeInput({ moveForward: true, crouch: true }),
    );

    expect(crouchingSpeed).toBeGreaterThan(0);
    expect(crouchingSpeed).toBeLessThan(standingSpeed);
    // Top speed is proportional to the movement force, so the crouch
    // multiplier is exactly the ratio between the two
    expect(crouchingSpeed).toBeCloseTo(
      standingSpeed * CROUCH_MOVEMENT_SPEED_MULTIPLIER,
      5,
    );
  });

  it("crouches in every movement direction", () => {
    for (const direction of [
      "moveForward",
      "moveBackward",
      "moveLeft",
      "moveRight",
    ] as const) {
      const standingSpeed = topSpeed(makeInput({ [direction]: true }));
      const crouchingSpeed = topSpeed(
        makeInput({ [direction]: true, crouch: true }),
      );
      expect(crouchingSpeed).toBeCloseTo(
        standingSpeed * CROUCH_MOVEMENT_SPEED_MULTIPLIER,
        5,
      );
    }
  });

  it("covers less ground per second while crouched", () => {
    function distanceTravelled(input: ClientControlsInput): number {
      let position: [number, number, number] = [0, 0, 0];
      let velocity: [number, number, number] = [0, 0, 0];
      for (let step = 0; step < 60; step++) {
        [position, velocity] = updatePlayerPosition(input, position, velocity);
      }
      return Math.hypot(position[0], position[2]);
    }

    expect(distanceTravelled(makeInput({ moveForward: true, crouch: true })))
      .toBeLessThan(distanceTravelled(makeInput({ moveForward: true })));
  });

  it("still comes to a dead stop when the movement keys are released", () => {
    let position: [number, number, number] = [0, 0, 0];
    let velocity: [number, number, number] = [0, 0, 0];
    const crouchWalking = makeInput({ moveForward: true, crouch: true });
    for (let step = 0; step < 120; step++) {
      [position, velocity] = updatePlayerPosition(
        crouchWalking,
        position,
        velocity,
      );
    }
    expect(Math.hypot(velocity[0], velocity[2])).toBeGreaterThan(1);

    const crouchingStill = makeInput({ crouch: true });
    for (let step = 0; step < 60; step++) {
      [position, velocity] = updatePlayerPosition(
        crouchingStill,
        position,
        velocity,
      );
    }
    expect(velocity[0]).toBe(0);
    expect(velocity[2]).toBe(0);
  });

  it("still lets a crouching player jump", () => {
    const position: [number, number, number] = [0, 0, 0];
    const velocity: [number, number, number] = [0, 0, 0];
    const [, jumpedVelocity] = updatePlayerPosition(
      makeInput({ jump: true, crouch: true }),
      position,
      velocity,
    );
    expect(jumpedVelocity[1]).toBeGreaterThan(0);
  });
});
