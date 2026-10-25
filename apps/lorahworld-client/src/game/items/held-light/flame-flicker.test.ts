import { describe, expect, test } from "bun:test";
import {
  flameFlickerIntensity,
  HELD_LIGHT_DAYLIGHT_SHARE,
  heldLightDaylightScale,
} from "./flame-flicker";

describe("heldLightDaylightScale", () => {
  test("a torch burns full at night and dim by day", () => {
    expect(heldLightDaylightScale(0)).toBe(1);
    expect(heldLightDaylightScale(1)).toBeCloseTo(HELD_LIGHT_DAYLIGHT_SHARE, 9);
    expect(heldLightDaylightScale(0.5)).toBeGreaterThan(HELD_LIGHT_DAYLIGHT_SHARE);
    expect(heldLightDaylightScale(0.5)).toBeLessThan(1);
    expect(heldLightDaylightScale(7)).toBeCloseTo(HELD_LIGHT_DAYLIGHT_SHARE, 9);
  });
});

describe("flameFlickerIntensity", () => {
  test("wavers round its base by no more than its flicker, never going out", () => {
    let low = Infinity;
    let high = -Infinity;
    for (let t = 0; t < 10; t += 1 / 120) {
      const value = flameFlickerIntensity(t, 0.4, 7, 0.15);
      low = Math.min(low, value);
      high = Math.max(high, value);
    }
    expect(low).toBeGreaterThanOrEqual(7 * 0.85 - 1e-9);
    expect(high).toBeLessThanOrEqual(7 * 1.15 + 1e-9);
    expect(high - low).toBeGreaterThan(1);
  });

  test("a steady light does not flicker, and two phases differ", () => {
    expect(flameFlickerIntensity(3.3, 1, 5, 0)).toBe(5);
    expect(flameFlickerIntensity(3.3, 0, 5, 0.2)).not.toBe(flameFlickerIntensity(3.3, 2, 5, 0.2));
  });
});
