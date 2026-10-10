import { describe, expect, test } from "bun:test";
import {
  JOYSTICK_DEAD_ZONE,
  JOYSTICK_SPRINT_THRESHOLD,
  isJoystickEngaged,
  isJoystickSprinting,
  joystickHeadingOffset,
  joystickKnobOffset,
  joystickMagnitude,
  joystickVectorFromPointer,
} from "./virtual-joystick";

const CENTER = { x: 100, y: 100 };
const RADIUS = 50;

describe("joystickVectorFromPointer", () => {
  test("a finger on the centre rests the stick", () => {
    expect(joystickVectorFromPointer(CENTER, CENTER, RADIUS)).toEqual({ x: 0, y: 0 });
  });

  test("up the screen is forward, right is right, scaled by the radius", () => {
    expect(joystickVectorFromPointer(CENTER, { x: 100, y: 75 }, RADIUS)).toEqual({ x: 0, y: 0.5 });
    expect(joystickVectorFromPointer(CENTER, { x: 125, y: 100 }, RADIUS)).toEqual({ x: 0.5, y: 0 });
    expect(joystickVectorFromPointer(CENTER, { x: 100, y: 150 }, RADIUS)).toEqual({ x: 0, y: -1 });
  });

  test("a finger past the rim is clamped to it, keeping its direction", () => {
    const vector = joystickVectorFromPointer(CENTER, { x: 400, y: -200 }, RADIUS);
    expect(joystickMagnitude(vector)).toBeCloseTo(1);
    expect(vector.x).toBeCloseTo(300 / Math.hypot(300, 300));
    expect(vector.y).toBeCloseTo(300 / Math.hypot(300, 300));
  });

  test("a stick with no radius never moves", () => {
    expect(joystickVectorFromPointer(CENTER, { x: 200, y: 200 }, 0)).toEqual({ x: 0, y: 0 });
  });
});

describe("engagement and sprinting", () => {
  test("a resting thumb inside the dead zone does not move the player", () => {
    expect(isJoystickEngaged(null)).toBe(false);
    expect(isJoystickEngaged({ x: 0, y: JOYSTICK_DEAD_ZONE / 2 })).toBe(false);
    expect(isJoystickEngaged({ x: 0, y: JOYSTICK_DEAD_ZONE })).toBe(true);
  });

  test("pushing to the rim sprints, but only in the forward half", () => {
    expect(isJoystickSprinting({ x: 0, y: 1 })).toBe(true);
    expect(isJoystickSprinting({ x: Math.SQRT1_2, y: Math.SQRT1_2 })).toBe(true);
    expect(isJoystickSprinting({ x: 0, y: JOYSTICK_SPRINT_THRESHOLD - 0.05 })).toBe(false);
    expect(isJoystickSprinting({ x: 1, y: 0 })).toBe(false);
    expect(isJoystickSprinting({ x: 0, y: -1 })).toBe(false);
    expect(isJoystickSprinting(null)).toBe(false);
  });
});

describe("joystickHeadingOffset", () => {
  test("straight up is straight ahead", () => {
    expect(joystickHeadingOffset({ x: 0, y: 1 })).toBeCloseTo(0);
    expect(joystickHeadingOffset({ x: 0, y: 0 })).toBe(0);
  });

  test("right turns the heading right (a smaller yaw), back turns it round", () => {
    expect(joystickHeadingOffset({ x: 1, y: 0 })).toBeCloseTo(-Math.PI / 2);
    expect(joystickHeadingOffset({ x: -1, y: 0 })).toBeCloseTo(Math.PI / 2);
    expect(Math.abs(joystickHeadingOffset({ x: 0, y: -1 }))).toBeCloseTo(Math.PI);
  });

  test("the heading walks the same way the camera basis does", () => {
    // Forward at yaw is (sin yaw, cos yaw); right is (-cos yaw, sin yaw).
    // Pushing the stick right must send the player along that right vector.
    const yaw = 0.7;
    const heading = yaw + joystickHeadingOffset({ x: 1, y: 0 });
    expect(Math.sin(heading)).toBeCloseTo(-Math.cos(yaw));
    expect(Math.cos(heading)).toBeCloseTo(Math.sin(yaw));
  });
});

describe("joystickKnobOffset", () => {
  test("draws forward as up the screen", () => {
    expect(joystickKnobOffset({ x: 0.5, y: 1 }, 40)).toEqual({ x: 20, y: -40 });
  });
});
