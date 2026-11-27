import { describe, expect, test } from "bun:test";
import {
  GAMEPAD_LOOK_DEAD_ZONE,
  GAMEPAD_LOOK_PITCH_RADIANS_PER_SECOND,
  GAMEPAD_LOOK_YAW_RADIANS_PER_SECOND,
  GAMEPAD_WALK_DEAD_ZONE,
  NO_GAMEPAD_LOOK,
  GAMEPAD_MENU_SCROLL_PIXELS_PER_SECOND,
  applyRadialDeadZone,
  gamepadLookDelta,
  gamepadMenuScroll,
  gamepadPreviewSpin,
  gamepadWalkStick,
} from "./gamepad-sticks";

describe("applyRadialDeadZone", () => {
  test("nothing on or inside the dead zone", () => {
    expect(applyRadialDeadZone({ x: 0.1, y: 0 }, 0.2)).toBeNull();
    expect(applyRadialDeadZone({ x: 0, y: 0.2 }, 0.2)).toBeNull();
    expect(applyRadialDeadZone({ x: 0, y: 0 }, 0)).toBeNull();
  });

  test("rescales the push past it from 0 to 1, keeping the heading", () => {
    const half = applyRadialDeadZone({ x: 0, y: 0.6 }, 0.2);
    expect(half?.x).toBe(0);
    expect(half?.y).toBeCloseTo(0.5);
    const rim = applyRadialDeadZone({ x: -Math.SQRT1_2, y: Math.SQRT1_2 }, 0.2);
    expect(Math.hypot(rim?.x ?? 0, rim?.y ?? 0)).toBeCloseTo(1);
    expect(rim?.x).toBeCloseTo(-Math.SQRT1_2);
  });
});

describe("gamepadWalkStick", () => {
  test("a stick resting inside the dead zone stands still", () => {
    expect(gamepadWalkStick({ x: GAMEPAD_WALK_DEAD_ZONE * 0.9, y: 0 })).toBeNull();
  });

  test("a push past it walks along its own heading", () => {
    expect(gamepadWalkStick({ x: 0.3, y: 0.2 })).toEqual({ x: 0.3, y: 0.2 });
  });
});

describe("gamepadLookDelta", () => {
  test("a resting stick, or no time, turns nothing", () => {
    expect(gamepadLookDelta({ x: GAMEPAD_LOOK_DEAD_ZONE / 2, y: 0 }, 1 / 60)).toBe(NO_GAMEPAD_LOOK);
    expect(gamepadLookDelta({ x: 1, y: 0 }, 0)).toBe(NO_GAMEPAD_LOOK);
  });

  test("full right turns right at the yaw rate; full up looks up at the pitch rate", () => {
    const right = gamepadLookDelta({ x: 1, y: 0 }, 0.5);
    expect(right.yaw).toBeCloseTo(GAMEPAD_LOOK_YAW_RADIANS_PER_SECOND * 0.5);
    expect(right.pitch).toBe(0);
    const up = gamepadLookDelta({ x: 0, y: 1 }, 0.5);
    expect(up.pitch).toBeCloseTo(GAMEPAD_LOOK_PITCH_RADIANS_PER_SECOND * 0.5);
    expect(gamepadLookDelta({ x: -1, y: -1 }, 0.5).yaw).toBeLessThan(0);
    expect(gamepadLookDelta({ x: -1, y: -1 }, 0.5).pitch).toBeLessThan(0);
  });

  test("the curve turns a half push much slower than half speed, for fine aim", () => {
    const half = gamepadLookDelta({ x: 0.5, y: 0 }, 1).yaw;
    const full = gamepadLookDelta({ x: 1, y: 0 }, 1).yaw;
    expect(half).toBeGreaterThan(0);
    expect(half / full).toBeLessThan(0.25);
  });

  test("scales with the frame's time, so the turn rate does not follow the frame rate", () => {
    const stick = { x: 0.8, y: 0.3 };
    const oneFrame = gamepadLookDelta(stick, 1 / 30);
    const twoFrames = gamepadLookDelta(stick, 1 / 60);
    expect(oneFrame.yaw).toBeCloseTo(twoFrames.yaw * 2);
    expect(oneFrame.pitch).toBeCloseTo(twoFrames.pitch * 2);
  });
});

describe("gamepadMenuScroll", () => {
  test("pulling the stick back scrolls down, pushing it up scrolls up, at the rate per second", () => {
    expect(gamepadMenuScroll({ x: 0, y: -1 }, 0.5)).toBeCloseTo(GAMEPAD_MENU_SCROLL_PIXELS_PER_SECOND * 0.5);
    expect(gamepadMenuScroll({ x: 0, y: 1 }, 0.5)).toBeCloseTo(-GAMEPAD_MENU_SCROLL_PIXELS_PER_SECOND * 0.5);
  });

  test("a resting or sideways stick scrolls nothing", () => {
    expect(gamepadMenuScroll({ x: 0, y: 0.1 }, 0.5)).toBe(0);
    expect(gamepadMenuScroll({ x: 1, y: 0 }, 0.5)).toBe(0);
    expect(gamepadMenuScroll({ x: 0, y: -1 }, 0)).toBe(0);
  });
});

describe("gamepadPreviewSpin", () => {
  test("pushed right turns the preview's front to the right; a resting or upright stick turns nothing", () => {
    expect(gamepadPreviewSpin({ x: 1, y: 0 }, 0.5)).toBeGreaterThan(0);
    expect(gamepadPreviewSpin({ x: -1, y: 0 }, 0.5)).toBeLessThan(0);
    expect(gamepadPreviewSpin({ x: 0, y: 1 }, 0.5)).toBe(0);
    expect(gamepadPreviewSpin({ x: 0.1, y: 0 }, 0.5)).toBe(0);
  });
});
