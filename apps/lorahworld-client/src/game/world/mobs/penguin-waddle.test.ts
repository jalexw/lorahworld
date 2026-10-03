import { describe, expect, test } from "bun:test";
import {
  PENGUIN_FOOT_MAX_LIFT,
  PENGUIN_WADDLE_MAX_ROLL,
  penguinFootLift,
  penguinWaddleRoll,
} from "./penguin-waddle";

// Sampled between the turning points, where neither foot is mid-switch
const PHASES = Array.from({ length: 64 }, (_, index) => ((index + 0.5) / 64) * Math.PI * 2);

describe("penguin waddle", () => {
  test("standing still it neither rolls nor lifts a foot", () => {
    for (const phase of PHASES) {
      expect(penguinWaddleRoll(phase, 0)).toBeCloseTo(0);
      expect(penguinFootLift(phase, -1, 0)).toBe(0);
      expect(penguinFootLift(phase, 1, 0)).toBe(0);
    }
  });

  test("it rolls both ways, within its limit, once per cycle", () => {
    const rolls = PHASES.map((phase) => penguinWaddleRoll(phase, 1));
    expect(Math.max(...rolls)).toBeCloseTo(PENGUIN_WADDLE_MAX_ROLL, 2);
    expect(Math.min(...rolls)).toBeCloseTo(-PENGUIN_WADDLE_MAX_ROLL, 2);
    expect(penguinWaddleRoll(Math.PI / 2, 0.5)).toBeCloseTo(PENGUIN_WADDLE_MAX_ROLL / 2);
  });

  test("never lifts both feet, and steps with the one it has rolled off", () => {
    let leftSteps = 0;
    let rightSteps = 0;
    for (const phase of PHASES) {
      const left = penguinFootLift(phase, -1, 1);
      const right = penguinFootLift(phase, 1, 1);
      expect(left > 0 && right > 0).toBeFalse();
      expect(Math.max(left, right)).toBeLessThanOrEqual(PENGUIN_FOOT_MAX_LIFT);
      const roll = penguinWaddleRoll(phase, 1);
      // Leaning left (positive roll) lifts the right foot, and the reverse
      if (right > 0) {
        expect(roll).toBeGreaterThan(0);
        rightSteps++;
      }
      if (left > 0) {
        expect(roll).toBeLessThan(0);
        leftSteps++;
      }
    }
    expect(leftSteps).toBeGreaterThan(0);
    expect(rightSteps).toBe(leftSteps);
  });
});
