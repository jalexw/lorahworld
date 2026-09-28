import { describe, expect, test } from "bun:test";
import { SPRINT_SPEED_MULTIPLIER, WALK_SPEED } from "@lorahworld/common/physics";
import {
  BASE_FIELD_OF_VIEW_DEGREES,
  BOW_DRAW_FIELD_OF_VIEW_MULTIPLIER,
  SPRINT_FIELD_OF_VIEW_MULTIPLIER,
  bowDrawFieldOfView,
  easeTowards,
  sprintFieldOfView,
  sprintSpeedFraction,
} from "./CameraFieldOfView";

const SPRINT_SPEED: number = WALK_SPEED * SPRINT_SPEED_MULTIPLIER;

describe("sprintSpeedFraction", () => {
  test("is 0 at or below the normal top speed", () => {
    expect(sprintSpeedFraction(0, WALK_SPEED)).toBe(0);
    expect(sprintSpeedFraction(WALK_SPEED * 0.5, WALK_SPEED)).toBe(0);
    expect(sprintSpeedFraction(WALK_SPEED, WALK_SPEED)).toBe(0);
  });

  test("is 1 at a full sprint, and stays there for a sprint-jump's lunge", () => {
    expect(sprintSpeedFraction(SPRINT_SPEED, WALK_SPEED)).toBeCloseTo(1, 10);
    expect(sprintSpeedFraction(SPRINT_SPEED * 1.4, WALK_SPEED)).toBe(1);
  });

  test("climbs with the speed in between", () => {
    const halfway: number = (WALK_SPEED + SPRINT_SPEED) / 2;
    expect(sprintSpeedFraction(halfway, WALK_SPEED)).toBeCloseTo(0.5, 10);
  });

  test("follows a Speed stat's normal top speed", () => {
    // A fast character jogging is not sprinting
    expect(sprintSpeedFraction(WALK_SPEED * 2, WALK_SPEED * 2)).toBe(0);
    expect(
      sprintSpeedFraction(SPRINT_SPEED * 2, WALK_SPEED * 2),
    ).toBeCloseTo(1, 10);
  });

  test("treats unusable inputs as not sprinting", () => {
    expect(sprintSpeedFraction(Number.NaN, WALK_SPEED)).toBe(0);
    expect(sprintSpeedFraction(SPRINT_SPEED, 0)).toBe(0);
    expect(sprintSpeedFraction(SPRINT_SPEED, Number.NaN)).toBe(0);
  });
});

describe("sprintFieldOfView", () => {
  test("is the base view at rest and widens by the multiplier at a full sprint", () => {
    expect(sprintFieldOfView(BASE_FIELD_OF_VIEW_DEGREES, 0)).toBe(
      BASE_FIELD_OF_VIEW_DEGREES,
    );
    expect(sprintFieldOfView(BASE_FIELD_OF_VIEW_DEGREES, 1)).toBeCloseTo(
      BASE_FIELD_OF_VIEW_DEGREES * SPRINT_FIELD_OF_VIEW_MULTIPLIER,
      10,
    );
  });

  test("clamps the fraction", () => {
    expect(sprintFieldOfView(50, 3)).toBeCloseTo(sprintFieldOfView(50, 1), 10);
    expect(sprintFieldOfView(50, -1)).toBe(50);
    expect(sprintFieldOfView(50, Number.NaN)).toBe(50);
  });

  test("widens only a little, so aiming never swims", () => {
    const wide: number = sprintFieldOfView(BASE_FIELD_OF_VIEW_DEGREES, 1);
    expect(wide).toBeGreaterThan(BASE_FIELD_OF_VIEW_DEGREES);
    expect(wide).toBeLessThan(BASE_FIELD_OF_VIEW_DEGREES * 1.2);
  });
});

describe("bowDrawFieldOfView", () => {
  test("narrows with the draw, down to the full-draw zoom", () => {
    expect(bowDrawFieldOfView(50, 0)).toBe(50);
    expect(bowDrawFieldOfView(50, 1)).toBeCloseTo(50 * BOW_DRAW_FIELD_OF_VIEW_MULTIPLIER);
    expect(bowDrawFieldOfView(50, 0.5)).toBeLessThan(50);
    expect(bowDrawFieldOfView(50, 0.5)).toBeGreaterThan(50 * BOW_DRAW_FIELD_OF_VIEW_MULTIPLIER);
    expect(bowDrawFieldOfView(50, 7)).toBeCloseTo(50 * BOW_DRAW_FIELD_OF_VIEW_MULTIPLIER);
    expect(bowDrawFieldOfView(50, Number.NaN)).toBe(50);
  });
});

describe("easeTowards", () => {
  test("closes about 63% of the gap per time constant", () => {
    expect(easeTowards(0, 1, 0.15, 0.15)).toBeCloseTo(1 - Math.exp(-1), 10);
  });

  test("is frame-rate independent", () => {
    let atSixty: number = 0;
    for (let frame = 0; frame < 60; frame++) {
      atSixty = easeTowards(atSixty, 1, 1 / 60, 0.15);
    }
    let atThirty: number = 0;
    for (let frame = 0; frame < 30; frame++) {
      atThirty = easeTowards(atThirty, 1, 1 / 30, 0.15);
    }
    expect(atSixty).toBeCloseTo(atThirty, 10);
  });

  test("never overshoots, and holds still without elapsed time", () => {
    expect(easeTowards(0, 1, 10, 0.15)).toBeLessThanOrEqual(1);
    expect(easeTowards(0.3, 1, 0, 0.15)).toBe(0.3);
    expect(easeTowards(0.3, 1, -1, 0.15)).toBe(0.3);
    expect(easeTowards(0.3, 1, Number.NaN, 0.15)).toBe(0.3);
  });

  test("jumps straight to the target without a time constant", () => {
    expect(easeTowards(0, 1, 0.01, 0)).toBe(1);
  });
});
