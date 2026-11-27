import { describe, expect, test } from "bun:test";
import {
  IDLE_GAMEPAD_MOVEMENT_INPUT,
  IDLE_MOVEMENT_INTENT,
  isMovementIntentWalking,
  mergeMovementIntents,
  movementIntentFromGamepad,
  movementIntentFromKeys,
  movementIntentFromTouch,
} from "./movement-intent";
import { JOYSTICK_DEAD_ZONE } from "./virtual-joystick";

describe("movementIntentFromKeys", () => {
  test("no keys held is idle", () => {
    expect(movementIntentFromKeys({})).toEqual(IDLE_MOVEMENT_INTENT);
  });

  test("WASD, the arrows, Space, Ctrl/C and Shift map to the intent", () => {
    expect(movementIntentFromKeys({ w: true, a: true, " ": true, shift: true })).toEqual({
      ...IDLE_MOVEMENT_INTENT,
      forward: true,
      left: true,
      jump: true,
      sprint: true,
    });
    expect(movementIntentFromKeys({ ArrowDown: true, ArrowRight: true, c: true })).toEqual({
      ...IDLE_MOVEMENT_INTENT,
      backward: true,
      right: true,
      crouch: true,
    });
    expect(movementIntentFromKeys({ ControlLeft: true, Space: true }).crouch).toBe(true);
    expect(movementIntentFromKeys({ ControlLeft: true, Space: true }).jump).toBe(true);
  });

  test("released keys (false entries) do not count", () => {
    expect(movementIntentFromKeys({ w: false, shift: false })).toEqual(IDLE_MOVEMENT_INTENT);
  });
});

describe("movementIntentFromTouch", () => {
  test("no finger on the stick and no buttons is idle", () => {
    expect(movementIntentFromTouch({ stick: null, jump: false, crouch: false })).toEqual(
      IDLE_MOVEMENT_INTENT,
    );
  });

  test("a resting thumb inside the dead zone does not walk", () => {
    const intent = movementIntentFromTouch({
      stick: { x: JOYSTICK_DEAD_ZONE / 2, y: 0 },
      jump: false,
      crouch: false,
    });
    expect(isMovementIntentWalking(intent)).toBe(false);
    expect(intent.headingOffset).toBe(0);
  });

  test("a pushed stick walks forward along its own heading", () => {
    const right = movementIntentFromTouch({ stick: { x: 0.6, y: 0 }, jump: false, crouch: false });
    expect(right.forward).toBe(true);
    expect(right.backward).toBe(false);
    expect(right.left).toBe(false);
    expect(right.right).toBe(false);
    expect(right.headingOffset).toBeCloseTo(-Math.PI / 2);
    expect(right.sprint).toBe(false);
  });

  test("the rim sprints, and the buttons jump and crouch", () => {
    const intent = movementIntentFromTouch({ stick: { x: 0, y: 1 }, jump: true, crouch: true });
    expect(intent.sprint).toBe(true);
    expect(intent.jump).toBe(true);
    expect(intent.crouch).toBe(true);
  });
});

describe("mergeMovementIntents", () => {
  const keysForward = movementIntentFromKeys({ w: true, shift: true });
  const stickBack = movementIntentFromTouch({ stick: { x: 0, y: -1 }, jump: true, crouch: false });

  test("a pushed stick decides the direction over the keys", () => {
    const merged = mergeMovementIntents(keysForward, stickBack);
    expect(merged.forward).toBe(true);
    expect(Math.abs(merged.headingOffset)).toBeCloseTo(Math.PI);
    // Held actions come from either
    expect(merged.jump).toBe(true);
    expect(merged.sprint).toBe(true);
  });

  test("with the stick at rest the keys steer, at the camera's own heading", () => {
    const merged = mergeMovementIntents(
      keysForward,
      movementIntentFromTouch({ stick: null, jump: false, crouch: true }),
    );
    expect(merged.forward).toBe(true);
    expect(merged.headingOffset).toBe(0);
    expect(merged.crouch).toBe(true);
  });

  test("two idle intents stay idle", () => {
    expect(mergeMovementIntents(IDLE_MOVEMENT_INTENT, IDLE_MOVEMENT_INTENT)).toEqual(
      IDLE_MOVEMENT_INTENT,
    );
  });
});

describe("movementIntentFromGamepad", () => {
  test("a resting pad is idle", () => {
    expect(movementIntentFromGamepad(IDLE_GAMEPAD_MOVEMENT_INPUT)).toEqual(IDLE_MOVEMENT_INTENT);
  });

  test("the stick walks forward along its heading, at the rim too, without sprinting", () => {
    const intent = movementIntentFromGamepad({ stick: { x: 1, y: 0 }, jump: false, crouch: false, sprint: false });
    expect(intent.forward).toBe(true);
    expect(intent.headingOffset).toBeCloseTo(-Math.PI / 2);
    expect(intent.sprint).toBe(false);
  });

  test("the sprint latch only sprints while the stick walks", () => {
    const walking = { stick: { x: 0, y: 1 }, jump: true, crouch: true, sprint: true };
    expect(movementIntentFromGamepad(walking)).toMatchObject({ sprint: true, jump: true, crouch: true });
    expect(movementIntentFromGamepad({ ...walking, stick: null }).sprint).toBe(false);
  });
});

describe("mergeMovementIntents with a gamepad", () => {
  const padLeft = movementIntentFromGamepad({ stick: { x: -1, y: 0 }, jump: false, crouch: true, sprint: false });
  const touchAtRest = movementIntentFromTouch({ stick: null, jump: true, crouch: false });

  test("the pad's stick steers when the touch stick rests", () => {
    const merged = mergeMovementIntents(movementIntentFromKeys({ w: true }), touchAtRest, padLeft);
    expect(merged.forward).toBe(true);
    expect(merged.headingOffset).toBeCloseTo(Math.PI / 2);
    expect(merged.jump).toBe(true);
    expect(merged.crouch).toBe(true);
  });

  test("the touch stick, pushed, goes before the pad's", () => {
    const touchBack = movementIntentFromTouch({ stick: { x: 0, y: -1 }, jump: false, crouch: false });
    expect(Math.abs(mergeMovementIntents(IDLE_MOVEMENT_INTENT, touchBack, padLeft).headingOffset)).toBeCloseTo(Math.PI);
  });
});
