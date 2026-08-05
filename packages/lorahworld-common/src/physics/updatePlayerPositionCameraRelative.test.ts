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
    timestamp: Date.now(),
    uid,
    socket_id: "sock1",
    sequence: 0,
    ...overrides,
  };
}

function step(
  input: ClientControlsInput,
): [position: [number, number, number], velocity: [number, number, number]] {
  return updatePlayerPosition(input, [0, 0, 0], [0, 0, 0]);
}

describe("updatePlayerPosition camera-relative movement", () => {
  it("keeps the legacy world-axis mapping when no cameraYaw is sent", () => {
    const [, forwardVelocity] = step(makeInput({ moveForward: true }));
    expect(forwardVelocity[0]).toBeCloseTo(0);
    expect(forwardVelocity[2]).toBeLessThan(0); // -z, "north"

    const [, leftVelocity] = step(makeInput({ moveLeft: true }));
    expect(leftVelocity[0]).toBeLessThan(0); // -x
    expect(leftVelocity[2]).toBeCloseTo(0);
  });

  it("treats a heading of PI exactly like the legacy mapping", () => {
    const withYaw = step(
      makeInput({ moveForward: true, moveRight: true, cameraYaw: Math.PI }),
    );
    const without = step(makeInput({ moveForward: true, moveRight: true }));

    expect(withYaw[1][0]).toBeCloseTo(without[1][0], 10);
    expect(withYaw[1][2]).toBeCloseTo(without[1][2], 10);
  });

  it("moves forward along the camera heading", () => {
    // Facing +z
    const [, southward] = step(
      makeInput({ moveForward: true, cameraYaw: 0 }),
    );
    expect(southward[0]).toBeCloseTo(0);
    expect(southward[2]).toBeGreaterThan(0);

    // Facing +x
    const [, eastward] = step(
      makeInput({ moveForward: true, cameraYaw: Math.PI / 2 }),
    );
    expect(eastward[0]).toBeGreaterThan(0);
    expect(eastward[2]).toBeCloseTo(0);
  });

  it("strafes perpendicular to the camera heading", () => {
    // Facing +x: the player's right hand points to +z
    const [, rightVelocity] = step(
      makeInput({ moveRight: true, cameraYaw: Math.PI / 2 }),
    );
    expect(rightVelocity[0]).toBeCloseTo(0);
    expect(rightVelocity[2]).toBeGreaterThan(0);

    const [, leftVelocity] = step(
      makeInput({ moveLeft: true, cameraYaw: Math.PI / 2 }),
    );
    expect(leftVelocity[0]).toBeCloseTo(0);
    expect(leftVelocity[2]).toBeLessThan(0);
  });

  it("moves at the same speed regardless of heading", () => {
    const [, legacyVelocity] = step(makeInput({ moveForward: true }));
    const legacySpeed = Math.hypot(legacyVelocity[0], legacyVelocity[2]);

    for (const cameraYaw of [0, 0.7, Math.PI / 2, -2.1]) {
      const [, velocity] = step(makeInput({ moveForward: true, cameraYaw }));
      expect(Math.hypot(velocity[0], velocity[2])).toBeCloseTo(legacySpeed, 10);
    }
  });

  it("ignores a non-finite cameraYaw instead of corrupting the simulation", () => {
    const [nanPosition, nanVelocity] = step(
      makeInput({ moveForward: true, cameraYaw: Number.NaN }),
    );
    const [legacyPosition, legacyVelocity] = step(
      makeInput({ moveForward: true }),
    );

    expect(nanPosition).toEqual(legacyPosition);
    expect(nanVelocity).toEqual(legacyVelocity);
    expect(nanVelocity.every((component) => Number.isFinite(component))).toBe(
      true,
    );
  });
});
