import { describe, expect, test } from "bun:test";
import { MAX_WIND_SPEED, getWindGust, getWindHeading, resolveWind } from "./wind";

describe("wind", () => {
  test("is the same for every client at the same moment", () => {
    expect(resolveWind(123_456, 0.6, 42)).toEqual(resolveWind(123_456, 0.6, 42));
  });

  test("blows along a unit heading on the ground plane", () => {
    const wind = resolveWind(98_765, 0.5);
    expect(Math.hypot(wind.x, wind.z)).toBeCloseTo(1);
    expect(Math.atan2(wind.z, wind.x)).toBeCloseTo(Math.atan2(Math.sin(wind.heading), Math.cos(wind.heading)));
  });

  test("its heading wanders slowly", () => {
    const a = getWindHeading(1_000_000);
    const b = getWindHeading(1_001_000);
    expect(Math.abs(b - a)).toBeLessThan(0.1);
  });

  test("gusts stay in [0, 1] and still air does not move", () => {
    for (let t = 0; t < 120_000; t += 3_331) {
      const gust = getWindGust(t);
      expect(gust).toBeGreaterThanOrEqual(0);
      expect(gust).toBeLessThanOrEqual(1);
      expect(resolveWind(t, 0).speed).toBe(0);
      expect(resolveWind(t, 1).speed).toBeLessThanOrEqual(MAX_WIND_SPEED);
    }
  });

  test("a gale outblows a breeze and bad strengths are clamped", () => {
    expect(resolveWind(5_000, 1).speed).toBeGreaterThan(resolveWind(5_000, 0.25).speed);
    expect(resolveWind(5_000, 7).strength).toBe(1);
    expect(resolveWind(5_000, Number.NaN).strength).toBe(0);
  });

  test("writes into the object it is given", () => {
    const out = resolveWind(0, 0);
    const again = resolveWind(10_000, 0.8, 0, out);
    expect(again).toBe(out);
    expect(out.strength).toBe(0.8);
  });
});
