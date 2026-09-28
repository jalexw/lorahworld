import { describe, expect, test } from "bun:test";
import {
  advanceGaitPhase,
  easeToward,
  gaitAmplitude,
  horizontalSpeed,
} from "./animal-gait";

describe("animal gait", () => {
  test("speed is horizontal: a fall does not make the legs run", () => {
    expect(horizontalSpeed([3, -20, 4])).toBe(5);
    expect(horizontalSpeed(undefined)).toBe(0);
  });

  test("the phase advances one full cycle per stride travelled, and wraps", () => {
    // 2 units/s for 0.5 s over a 1-unit stride: one whole cycle, back to 0
    expect(advanceGaitPhase(0, 2, 0.5, 1)).toBeCloseTo(0);
    expect(advanceGaitPhase(0, 1, 0.25, 1)).toBeCloseTo(Math.PI / 2);
    expect(advanceGaitPhase(1, 0, 10, 1)).toBe(1);
    expect(() => advanceGaitPhase(0, 1, 1, 0)).toThrow();
  });

  test("the legs are still standing still, and swing a full stride at speed", () => {
    expect(gaitAmplitude(0, 5)).toBe(0);
    expect(gaitAmplitude(0.05, 5)).toBe(0);
    expect(gaitAmplitude(2.55, 5)).toBeCloseTo(0.5);
    expect(gaitAmplitude(5, 5)).toBe(1);
    expect(gaitAmplitude(12, 5)).toBe(1);
  });

  test("easing closes in on the target without overshooting", () => {
    const halfway = easeToward(0, 1, Math.LN2 * 0.2, 0.2);
    expect(halfway).toBeCloseTo(0.5);
    expect(easeToward(0, 1, 100, 0.2)).toBeCloseTo(1);
    expect(easeToward(0, 1, 0.1, 0)).toBe(1);
  });
});
