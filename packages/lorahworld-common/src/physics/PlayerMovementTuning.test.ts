import { describe, it, expect } from "bun:test";
import {
  CROUCH_MOVEMENT_SPEED_MULTIPLIER,
  MAX_CONTROL_RETENTION,
  SPRINT_SPEED_MULTIPLIER,
  WALK_SPEED,
  isSprintingInput,
  movementAccelerationPerStep,
  movementTargetSpeed,
  movementWishDirection,
} from "./PlayerMovementTuning";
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
    cameraYaw: Math.PI,
    ...overrides,
  };
}

describe("isSprintingInput", () => {
  it("sprints only while holding sprint and pushing forward", () => {
    expect(isSprintingInput(makeInput({ sprint: true, moveForward: true }))).toBeTrue();
    expect(isSprintingInput(makeInput({ sprint: true }))).toBeFalse();
    expect(isSprintingInput(makeInput({ moveForward: true }))).toBeFalse();
    expect(isSprintingInput(null)).toBeFalse();
  });

  it("keeps sprinting while strafing but not while backpedalling or crouching", () => {
    expect(
      isSprintingInput(makeInput({ sprint: true, moveForward: true, moveLeft: true })),
    ).toBeTrue();
    expect(
      isSprintingInput(makeInput({ sprint: true, moveForward: true, moveBackward: true })),
    ).toBeFalse();
    expect(
      isSprintingInput(makeInput({ sprint: true, moveForward: true, crouch: true })),
    ).toBeFalse();
  });
});

describe("movementTargetSpeed", () => {
  it("walks at Minecraft's walking speed by default", () => {
    expect(movementTargetSpeed(makeInput({ moveForward: true }), 1)).toBe(WALK_SPEED);
    expect(movementTargetSpeed(null, 1)).toBe(WALK_SPEED);
  });

  it("scales for sprinting, crouching and the Speed stat", () => {
    expect(movementTargetSpeed(makeInput({ sprint: true, moveForward: true }), 1)).toBeCloseTo(
      WALK_SPEED * SPRINT_SPEED_MULTIPLIER,
      10,
    );
    expect(movementTargetSpeed(makeInput({ crouch: true, moveForward: true }), 1)).toBeCloseTo(
      WALK_SPEED * CROUCH_MOVEMENT_SPEED_MULTIPLIER,
      10,
    );
    expect(movementTargetSpeed(makeInput({ moveForward: true }), 2)).toBeCloseTo(WALK_SPEED * 2, 10);
  });

  it("crouching wins over sprinting", () => {
    expect(
      movementTargetSpeed(makeInput({ sprint: true, crouch: true, moveForward: true }), 1),
    ).toBeCloseTo(WALK_SPEED * CROUCH_MOVEMENT_SPEED_MULTIPLIER, 10);
  });

  it("treats a bad Speed multiplier as neutral", () => {
    for (const bad of [0, -1, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(movementTargetSpeed(makeInput(), bad)).toBe(WALK_SPEED);
    }
  });
});

describe("movementWishDirection", () => {
  it("is nothing when no key (or cancelling keys) are held", () => {
    expect(movementWishDirection(makeInput(), Math.PI).moving).toBeFalse();
    expect(
      movementWishDirection(makeInput({ moveForward: true, moveBackward: true }), Math.PI).moving,
    ).toBeFalse();
    expect(movementWishDirection(null, 0).moving).toBeFalse();
  });

  it("follows the camera heading", () => {
    // Heading PI: forward is -z (the legacy world-axis mapping)
    const forward = movementWishDirection(makeInput({ moveForward: true }), Math.PI);
    expect(forward.x).toBeCloseTo(0, 10);
    expect(forward.z).toBeCloseTo(-1, 10);
    const right = movementWishDirection(makeInput({ moveRight: true }), Math.PI);
    expect(right.x).toBeCloseTo(1, 10);
    expect(right.z).toBeCloseTo(0, 10);
    // Heading PI/2: forward is +x
    const east = movementWishDirection(makeInput({ moveForward: true }), Math.PI / 2);
    expect(east.x).toBeCloseTo(1, 10);
    expect(east.z).toBeCloseTo(0, 10);
  });

  it("normalises a diagonal so it is no faster than a single axis", () => {
    const diagonal = movementWishDirection(
      makeInput({ moveForward: true, moveRight: true }),
      Math.PI,
    );
    expect(Math.hypot(diagonal.x, diagonal.z)).toBeCloseTo(1, 10);
    expect(diagonal.x).toBeCloseTo(Math.SQRT1_2, 10);
    expect(diagonal.z).toBeCloseTo(-Math.SQRT1_2, 10);
  });
});

describe("movementAccelerationPerStep", () => {
  it("balances the footing exactly at the target speed", () => {
    for (const retention of [0.5, 0.8, MAX_CONTROL_RETENTION]) {
      const a = movementAccelerationPerStep(WALK_SPEED, retention);
      // v = (v + a) * r has its fixed point at the target speed
      expect((WALK_SPEED + a) * retention).toBeCloseTo(WALK_SPEED, 10);
    }
  });

  it("pushes no harder on slipperier footing than the control cap allows", () => {
    const capped = movementAccelerationPerStep(WALK_SPEED, MAX_CONTROL_RETENTION);
    expect(movementAccelerationPerStep(WALK_SPEED, 1)).toBeCloseTo(capped, 10);
    expect(movementAccelerationPerStep(WALK_SPEED, 0.995)).toBeCloseTo(capped, 10);
  });

  it("does not push at all on footing that sheds everything", () => {
    expect(movementAccelerationPerStep(WALK_SPEED, 0)).toBe(0);
    expect(movementAccelerationPerStep(WALK_SPEED, -1)).toBe(0);
  });
});
