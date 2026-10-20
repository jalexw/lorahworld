import { describe, expect, test } from "bun:test";
import {
  easeOutCubic,
  effectProgress,
  fadeEnvelope,
  loopPhase,
  loopSwell,
} from "./effect-timeline";

describe("effect timeline", () => {
  test("progress runs 0..1 over the duration and clamps either side", () => {
    expect(effectProgress(1000, 900, 500)).toBe(0);
    expect(effectProgress(1000, 1250, 500)).toBe(0.5);
    expect(effectProgress(1000, 9000, 500)).toBe(1);
    expect(effectProgress(1000, 1000, 0)).toBe(1);
  });

  test("ease out starts fast and settles at 1", () => {
    expect(easeOutCubic(0)).toBe(0);
    expect(easeOutCubic(1)).toBe(1);
    expect(easeOutCubic(0.25)).toBeGreaterThan(0.25);
    expect(easeOutCubic(2)).toBe(1);
  });

  test("the envelope rises, holds and falls", () => {
    expect(fadeEnvelope(0, 0.1, 0.3)).toBe(0);
    expect(fadeEnvelope(0.05, 0.1, 0.3)).toBeCloseTo(0.5);
    expect(fadeEnvelope(0.5, 0.1, 0.3)).toBe(1);
    expect(fadeEnvelope(0.85, 0.1, 0.3)).toBeCloseTo(0.5);
    expect(fadeEnvelope(1, 0.1, 0.3)).toBe(0);
    // No fade in: full from the start
    expect(fadeEnvelope(0, 0, 0.5)).toBe(1);
  });

  test("loops wrap into [0, 1) and swell in their middle", () => {
    expect(loopPhase(0, 2)).toBe(0);
    expect(loopPhase(3, 2)).toBeCloseTo(0.5);
    expect(loopPhase(1, 2, 0.75)).toBeCloseTo(0.25);
    expect(loopPhase(5, 0)).toBe(0);
    expect(loopSwell(0)).toBeCloseTo(0);
    expect(loopSwell(0.5)).toBeCloseTo(1);
    expect(loopSwell(1)).toBeCloseTo(0);
  });
});
