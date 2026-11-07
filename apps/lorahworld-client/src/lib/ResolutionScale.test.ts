import { describe, expect, test } from "bun:test";
import {
  AUTO_MIN_PIXEL_RATIO,
  autoPixelRatioSteps,
  basePixelRatio,
  fixedPixelRatio,
  MAX_PIXEL_RATIO,
  resolutionScaleSchema,
  shouldAntialias,
} from "./ResolutionScale";

describe("the canvas resolution", () => {
  test("draws at the screen's ratio, never denser than 2×", () => {
    expect(basePixelRatio(1)).toBe(1);
    expect(basePixelRatio(1.5)).toBe(1.5);
    expect(basePixelRatio(3)).toBe(MAX_PIXEL_RATIO);
    expect(basePixelRatio(Number.NaN)).toBe(1);
    expect(basePixelRatio(0)).toBe(1);
  });

  test("scales a fixed setting from that ratio", () => {
    expect(fixedPixelRatio("100", 3)).toBe(2);
    expect(fixedPixelRatio("75", 2)).toBe(1.5);
    expect(fixedPixelRatio("50", 1)).toBe(0.5);
    expect(fixedPixelRatio("auto", 2)).toBe(2);
  });

  test("gives Auto finer to coarser steps, never coarser than its floor", () => {
    for (const device of [1, 1.25, 1.5, 2, 3]) {
      const steps = autoPixelRatioSteps(device);
      expect(steps[0]).toBe(basePixelRatio(device));
      expect(steps.every((ratio, i) => i === 0 || ratio < steps[i - 1]!)).toBe(true);
      expect(Math.min(...steps)).toBeGreaterThanOrEqual(AUTO_MIN_PIXEL_RATIO - 1e-9);
    }
    // A 2× screen can halve its pixel count twice over; a 1× one barely at all
    expect(autoPixelRatioSteps(2)).toEqual([2, 1.7, 1.4, 1.2, 1]);
    expect(autoPixelRatioSteps(1)).toEqual([1, 0.85]);
  });

  test("asks for antialiasing only below 2×", () => {
    expect(shouldAntialias(1)).toBe(true);
    expect(shouldAntialias(1.5)).toBe(true);
    expect(shouldAntialias(2)).toBe(false);
    expect(shouldAntialias(3)).toBe(false);
  });

  test("offers Auto first", () => {
    expect(resolutionScaleSchema.options[0]).toBe("auto");
  });
});
