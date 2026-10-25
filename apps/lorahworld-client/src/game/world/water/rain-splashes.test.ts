import { describe, expect, it } from "bun:test";
import {
  RAIN_SPLASH_LIFE,
  RAIN_SPLASH_MAX_PERIOD,
  RAIN_SPLASH_RADIUS,
  RAIN_SPLASH_SLOTS,
  createRainSplashPool,
  rainLandingHeight,
  rainSplashChance,
  resetRainSplashPool,
  rollRainSplashes,
  writeRainSplashMatrices,
  type IRainSurface,
} from "./rain-splashes";

/** Flat ground at y 2, a pond over x < -5 (surface 2.5), a roof over the 3 × 3 cells by the origin. */
const SURFACE: IRainSurface = {
  ground: (x) => (x < -5 ? 1 : 2),
  water: (x) => (x < -5 ? 2.5 : null),
  column: (x, z) => (Math.abs(Math.floor(x)) <= 1 && Math.abs(Math.floor(z)) <= 1 ? [2, 6] : undefined),
};

function splashesAt(time: number, chance: number, seed: number = 1): Float32Array {
  const pool = createRainSplashPool();
  rollRainSplashes(pool, time, chance, 0, 0, seed, SURFACE);
  return pool.positions;
}

describe("rain splashes", () => {
  it("splash only in the rain, out from under cover and above water", () => {
    expect(rainSplashChance(0, 0, false, false)).toBe(0);
    expect(rainSplashChance(1, 1, false, false)).toBe(0); // snow
    expect(rainSplashChance(1, 0, true, false)).toBe(0); // sheltered
    expect(rainSplashChance(1, 0, false, true)).toBe(0); // under water
    expect(rainSplashChance(1, 0, false, false)).toBeGreaterThan(0);
    expect(rainSplashChance(1.6, 0, false, false)).toBeGreaterThan(rainSplashChance(1, 0, false, false));
    expect(rainSplashChance(5, 0, false, false)).toBe(1);
  });

  it("lands on the highest solid block or the ground, and never in water", () => {
    expect(rainLandingHeight(SURFACE, 0.5, 0.5)).toBe(7);
    expect(rainLandingHeight(SURFACE, 4.5, 0.5)).toBe(2);
    expect(rainLandingHeight(SURFACE, -8, 0)).toBeNull();
  });

  it("drops splashes around the camera, deterministically, on the surfaces", () => {
    const positions = splashesAt(10, 1);
    let landed = 0;
    for (let slot = 0; slot < RAIN_SPLASH_SLOTS; slot++) {
      const [x, y, z] = [positions[slot * 3]!, positions[slot * 3 + 1]!, positions[slot * 3 + 2]!];
      if (Number.isNaN(y)) {
        expect(x).toBeLessThan(-5); // only the drops falling in the pond are missing
        continue;
      }
      landed++;
      expect(Math.hypot(x, z)).toBeLessThanOrEqual(RAIN_SPLASH_RADIUS + 1e-4);
      expect(y).toBeCloseTo(rainLandingHeight(SURFACE, x, z)!, 5);
    }
    expect(landed).toBeGreaterThan(RAIN_SPLASH_SLOTS / 2);
    expect(Array.from(splashesAt(10, 1))).toEqual(Array.from(positions));
    expect(Array.from(splashesAt(10, 1, 2))).not.toEqual(Array.from(positions));
  });

  it("rolls fewer drops in lighter rain", () => {
    const count = (chance: number): number =>
      Array.from(splashesAt(10, chance).filter((_, i) => i % 3 === 1)).filter((y) => !Number.isNaN(y)).length;
    expect(count(0)).toBe(0);
    expect(count(0.2)).toBeLessThan(count(0.9));
  });

  it("rolls each slot once per cycle, and afresh after a reset", () => {
    const pool = createRainSplashPool();
    expect(rollRainSplashes(pool, 5, 1, 0, 0, 1, SURFACE)).toBe(RAIN_SPLASH_SLOTS);
    expect(rollRainSplashes(pool, 5, 1, 0, 0, 1, SURFACE)).toBe(0);
    const later: number = rollRainSplashes(pool, 5 + RAIN_SPLASH_MAX_PERIOD / 4, 1, 0, 0, 1, SURFACE);
    expect(later).toBeGreaterThan(0);
    expect(later).toBeLessThan(RAIN_SPLASH_SLOTS);
    resetRainSplashPool(pool);
    expect(rollRainSplashes(pool, 5, 1, 0, 0, 1, SURFACE)).toBe(RAIN_SPLASH_SLOTS);
  });

  it("shows a splash briefly at the start of its cycle, as a flat crown over its spot", () => {
    const pool = createRainSplashPool();
    const out = new Float32Array(RAIN_SPLASH_SLOTS * 16);
    let shown = 0;
    let seen = 0;
    for (let t = 20; t < 24; t += 1 / 60) {
      rollRainSplashes(pool, t, 1, 50, 50, 3, SURFACE);
      const count: number = writeRainSplashMatrices(pool, t, out);
      expect(count).toBeLessThan(RAIN_SPLASH_SLOTS);
      shown += count;
      seen++;
      for (let i = 0; i < count; i++) {
        const width: number = out[i * 16]!;
        const height: number = out[i * 16 + 5]!;
        expect(width).toBeGreaterThan(0);
        expect(height).toBeGreaterThan(0);
        expect(out[i * 16 + 13]!).toBeGreaterThanOrEqual(2); // over the ground
        expect(Math.hypot(out[i * 16 + 12]! - 50, out[i * 16 + 14]! - 50)).toBeLessThanOrEqual(RAIN_SPLASH_RADIUS + 1e-3);
      }
    }
    // On average about LIFE / period of the slots show at once
    const average: number = shown / seen;
    expect(average).toBeGreaterThan(RAIN_SPLASH_SLOTS * (RAIN_SPLASH_LIFE / RAIN_SPLASH_MAX_PERIOD) * 0.6);
    expect(average).toBeLessThan(RAIN_SPLASH_SLOTS * 0.6);
  });
});
