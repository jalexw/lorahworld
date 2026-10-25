import { describe, expect, it } from "bun:test";
import { clamp01, easeToward, edgeFade, fract, lerpAngle, smoothstep } from "./life-math";

describe("life math", () => {
  it("clamps to [0, 1]", () => {
    expect(clamp01(-2)).toBe(0);
    expect(clamp01(0.25)).toBe(0.25);
    expect(clamp01(3)).toBe(1);
  });

  it("steps smoothly either way round", () => {
    expect(smoothstep(0, 1, -1)).toBe(0);
    expect(smoothstep(0, 1, 0.5)).toBeCloseTo(0.5);
    expect(smoothstep(0, 1, 2)).toBe(1);
    // Reversed edges rise as x falls
    expect(smoothstep(0.4, 0.1, 0.5)).toBe(0);
    expect(smoothstep(0.4, 0.1, 0.05)).toBe(1);
    expect(smoothstep(0.4, 0.1, 0.25)).toBeCloseTo(0.5);
    // Equal edges are a hard step
    expect(smoothstep(1, 1, 0.9)).toBe(0);
    expect(smoothstep(1, 1, 1)).toBe(1);
  });

  it("takes the fractional part of negative numbers too", () => {
    expect(fract(2.25)).toBeCloseTo(0.25);
    expect(fract(-0.25)).toBeCloseTo(0.75);
  });

  it("fades out over the last stretch of a volume's radius", () => {
    expect(edgeFade(0, 20, 5)).toBe(1);
    expect(edgeFade(15, 20, 5)).toBe(1);
    expect(edgeFade(17.5, 20, 5)).toBeCloseTo(0.5);
    expect(edgeFade(20, 20, 5)).toBe(0);
    expect(edgeFade(30, 20, 5)).toBe(0);
  });

  it("blends headings the short way round", () => {
    expect(lerpAngle(0, 1, 0.5)).toBeCloseTo(0.5);
    // From just under +π to just over -π is a short step, not a whole turn
    const turned: number = lerpAngle(3, -3, 0.5);
    expect(Math.abs(Math.cos(turned) - Math.cos(Math.PI))).toBeLessThan(0.02);
  });

  it("eases toward a target independently of the frame rate", () => {
    let fine: number = 0;
    for (let i = 0; i < 10; i++) {
      fine = easeToward(fine, 1, 2, 0.1);
    }
    expect(fine).toBeCloseTo(easeToward(0, 1, 2, 1));
    expect(easeToward(0.5, 1, 2, 0)).toBe(0.5);
  });
});
