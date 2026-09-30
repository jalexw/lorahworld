import { describe, expect, test } from "bun:test";
import {
  generateStarField,
  MIN_STAR_BRIGHTNESS,
  STAR_COUNT,
  STAR_SIZES_PX,
  starBrightnessFromRoll,
  starSizeForBrightness,
} from "./star-field";

describe("star field", () => {
  const field = generateStarField();

  test("has STAR_COUNT stars with every attribute sized to match", () => {
    expect(field.count).toBe(STAR_COUNT);
    expect(field.directions.length).toBe(STAR_COUNT * 3);
    expect(field.tints.length).toBe(STAR_COUNT * 3);
    expect(field.sizes.length).toBe(STAR_COUNT);
    expect(field.brightness.length).toBe(STAR_COUNT);
    expect(field.twinkle_offsets.length).toBe(STAR_COUNT);
  });

  test("is the same sky on every generation", () => {
    const again = generateStarField();
    expect(Array.from(again.directions)).toEqual(Array.from(field.directions));
    expect(Array.from(again.brightness)).toEqual(Array.from(field.brightness));
    const other = generateStarField(STAR_COUNT, 1234);
    expect(Array.from(other.directions)).not.toEqual(Array.from(field.directions));
  });

  test("every star is a unit direction", () => {
    for (let i = 0; i < field.count; i++) {
      const x = field.directions[i * 3]!;
      const y = field.directions[i * 3 + 1]!;
      const z = field.directions[i * 3 + 2]!;
      expect(Math.hypot(x, y, z)).toBeCloseTo(1, 4);
    }
  });

  test("covers the whole sphere: roughly half the stars above the horizon, spread round every side", () => {
    let above = 0;
    const quadrants = [0, 0, 0, 0];
    for (let i = 0; i < field.count; i++) {
      const x = field.directions[i * 3]!;
      const y = field.directions[i * 3 + 1]!;
      const z = field.directions[i * 3 + 2]!;
      if (y > 0) above++;
      quadrants[(x >= 0 ? 0 : 1) + (z >= 0 ? 0 : 2)]!++;
    }
    expect(above / field.count).toBeGreaterThan(0.4);
    expect(above / field.count).toBeLessThan(0.6);
    for (const count of quadrants) {
      expect(count / field.count).toBeGreaterThan(0.18);
    }
  });

  test("most stars are dim and small; a few are bright and big", () => {
    let small = 0;
    let big = 0;
    for (let i = 0; i < field.count; i++) {
      const b = field.brightness[i]!;
      expect(b).toBeGreaterThanOrEqual(MIN_STAR_BRIGHTNESS - 1e-6);
      expect(b).toBeLessThanOrEqual(1);
      expect(STAR_SIZES_PX as readonly number[]).toContain(field.sizes[i]!);
      if (field.sizes[i] === STAR_SIZES_PX[0]) small++;
      if (field.sizes[i] === STAR_SIZES_PX[2]) big++;
    }
    expect(small / field.count).toBeGreaterThan(0.6);
    expect(big).toBeGreaterThan(0);
    expect(big / field.count).toBeLessThan(0.08);
  });

  test("twinkle offsets span a full cycle", () => {
    for (const offset of field.twinkle_offsets) {
      expect(offset).toBeGreaterThanOrEqual(0);
      expect(offset).toBeLessThan(2 * Math.PI);
    }
  });
});

describe("star brightness and size", () => {
  test("brightness spans [MIN_STAR_BRIGHTNESS, 1] and grows with the roll", () => {
    expect(starBrightnessFromRoll(0)).toBe(MIN_STAR_BRIGHTNESS);
    expect(starBrightnessFromRoll(1)).toBe(1);
    expect(starBrightnessFromRoll(0.9)).toBeGreaterThan(starBrightnessFromRoll(0.5));
  });

  test("brighter stars are never smaller", () => {
    let previous = 0;
    for (let b = MIN_STAR_BRIGHTNESS; b <= 1; b += 0.01) {
      const size = starSizeForBrightness(b);
      expect(size).toBeGreaterThanOrEqual(previous);
      previous = size;
    }
  });
});
