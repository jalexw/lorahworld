import { describe, expect, it } from "bun:test";
import {
  ATMOSPHERE_EASE_PER_SECOND,
  atmosphereBlendFactor,
  easeFactor,
  moveToward,
} from "./atmosphere-easing";

describe("atmosphere easing", () => {
  it("closes part of the gap each frame, more the longer the frame", () => {
    const short = easeFactor(1 / 60);
    const long = easeFactor(1 / 20);
    expect(short).toBeGreaterThan(0);
    expect(short).toBeLessThan(long);
    expect(long).toBeLessThan(1);
    expect(easeFactor(1)).toBeCloseTo(1 - Math.exp(-ATMOSPHERE_EASE_PER_SECOND));
  });

  it("is frame-rate independent", () => {
    // Two half-length frames land where one full-length frame does.
    const half = easeFactor(0.05);
    const afterTwoHalves = moveToward(moveToward(0, 1, half), 1, half);
    expect(afterTwoHalves).toBeCloseTo(moveToward(0, 1, easeFactor(0.1)));
  });

  it("jumps straight to the first look from the world's clock", () => {
    // Joining at night: the placeholder daylight is replaced, not dimmed.
    const t = atmosphereBlendFactor(1 / 60, true);
    expect(t).toBe(1);
    expect(moveToward(1, 0.05, t)).toBeCloseTo(0.05);
  });

  it("eases every later change", () => {
    expect(atmosphereBlendFactor(1 / 60, false)).toBe(easeFactor(1 / 60));
    expect(atmosphereBlendFactor(1 / 60, false)).toBeLessThan(1);
  });
});
