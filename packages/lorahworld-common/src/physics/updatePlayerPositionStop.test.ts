import { describe, it, expect } from "bun:test";
import { updatePlayerPosition } from "./updatePlayerPosition";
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

describe("updatePlayerPosition stopping behaviour", () => {
  it("comes to a dead stop shortly after movement input is released", () => {
    let position: [number, number, number] = [0, 0, 0];
    let velocity: [number, number, number] = [0, 0, 0];

    // Walk long enough to reach full speed
    const walking = makeInput({ moveRight: true });
    for (let step = 0; step < 120; step++) {
      [position, velocity] = updatePlayerPosition(walking, position, velocity);
    }
    expect(Math.hypot(velocity[0], velocity[2])).toBeGreaterThan(1);

    // Release the keys: friction decays the velocity and then snaps it to a
    // dead stop, all within a second of fixed steps
    const released = makeInput();
    let steps = 0;
    while ((velocity[0] !== 0 || velocity[2] !== 0) && steps < 60) {
      [position, velocity] = updatePlayerPosition(released, position, velocity);
      steps++;
    }
    expect(velocity[0]).toBe(0);
    expect(velocity[2]).toBe(0);
    expect(steps).toBeLessThan(60);

    // ...and stays at rest instead of drifting
    const [restPosition, restVelocity] = updatePlayerPosition(
      released,
      position,
      velocity,
    );
    expect(restPosition[0]).toBe(position[0]);
    expect(restPosition[2]).toBe(position[2]);
    expect(restVelocity[0]).toBe(0);
    expect(restVelocity[2]).toBe(0);
  });

  it("does not snap a moving player to a stop while input is held", () => {
    let position: [number, number, number] = [0, 0, 0];
    let velocity: [number, number, number] = [0, 0, 0];

    const walking = makeInput({ moveRight: true });
    for (let step = 0; step < 10; step++) {
      const before = position[0];
      [position, velocity] = updatePlayerPosition(walking, position, velocity);
      expect(position[0]).toBeGreaterThan(before);
    }
    expect(velocity[0]).toBeGreaterThan(0);
  });
});
