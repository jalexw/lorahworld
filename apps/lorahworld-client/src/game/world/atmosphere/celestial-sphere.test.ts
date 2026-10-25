import { describe, expect, test } from "bun:test";
import {
  getSunHeight,
  MIDNIGHT_PHASE,
  NOON_PHASE,
  SUNRISE_PHASE,
  SUNSET_PHASE,
} from "@lorahworld/common/WorldTime";
import {
  CELESTIAL_LATITUDE_RADIANS,
  getCelestialPole,
  getSkyRotationAngle,
  getMoonDirection,
  getSunDirection,
  getSunHorizonFade,
  getSunTint,
  rotateAboutAxis,
  SUN_AT_SUNRISE,
  SUN_TINT_HIGH,
  SUN_TINT_LOW,
  type Vec3,
} from "./celestial-sphere";

function expectVecClose(actual: Vec3, expected: Vec3): void {
  expect(actual[0]).toBeCloseTo(expected[0], 6);
  expect(actual[1]).toBeCloseTo(expected[1], 6);
  expect(actual[2]).toBeCloseTo(expected[2], 6);
}

function length(v: Vec3): number {
  return Math.hypot(v[0], v[1], v[2]);
}

describe("the sun's path", () => {
  test("rises due east, stands in the southern sky at noon and sets due west", () => {
    expectVecClose(getSunDirection(SUNRISE_PHASE), [1, 0, 0]);
    expectVecClose(getSunDirection(SUNSET_PHASE), [-1, 0, 0]);
    const noon = getSunDirection(NOON_PHASE);
    expect(noon[0]).toBeCloseTo(0, 6);
    expect(noon[1]).toBeCloseTo(Math.cos(CELESTIAL_LATITUDE_RADIANS), 6);
    // South is +z (north is -z on the map)
    expect(noon[2]).toBeGreaterThan(0);
  });

  test("is below the horizon at midnight", () => {
    expect(getSunDirection(MIDNIGHT_PHASE)[1]).toBeLessThan(0);
  });

  test("is up exactly while the world clock says the sun is up", () => {
    for (let phase = 0; phase < 1; phase += 0.01) {
      const height: number = getSunDirection(phase)[1];
      expect(Math.sign(Math.round(height * 1e9))).toBe(
        Math.sign(Math.round(getSunHeight(phase) * 1e9)),
      );
    }
  });

  test("is always a unit direction", () => {
    for (let phase = 0; phase < 1; phase += 0.05) {
      expect(length(getSunDirection(phase))).toBeCloseTo(1, 6);
    }
  });

  test("rides the same turning sphere as the stars", () => {
    const pole = getCelestialPole();
    for (let phase = 0; phase < 1; phase += 0.07) {
      expectVecClose(
        rotateAboutAxis(SUN_AT_SUNRISE, pole, getSkyRotationAngle(phase)),
        getSunDirection(phase),
      );
    }
  });
});

describe("the celestial pole", () => {
  test("stands above the northern horizon by the latitude", () => {
    const pole = getCelestialPole();
    expect(length(pole)).toBeCloseTo(1, 6);
    expect(pole[0]).toBe(0);
    expect(Math.asin(pole[1])).toBeCloseTo(CELESTIAL_LATITUDE_RADIANS, 6);
    expect(pole[2]).toBeLessThan(0);
  });

  test("stays put as the sky turns", () => {
    const pole = getCelestialPole();
    expectVecClose(rotateAboutAxis(pole, pole, getSkyRotationAngle(0.3)), pole);
  });
});

describe("the sun near the horizon", () => {
  test("shows whole above the horizon and not at all well below it", () => {
    expect(getSunHorizonFade(0.5)).toBe(1);
    expect(getSunHorizonFade(0.02)).toBe(1);
    expect(getSunHorizonFade(-0.5)).toBe(0);
    const setting: number = getSunHorizonFade(-0.03);
    expect(setting).toBeGreaterThan(0);
    expect(setting).toBeLessThan(1);
  });

  test("is orange on the horizon and white high in the sky", () => {
    expect(getSunTint(0)).toEqual(SUN_TINT_LOW);
    expect(getSunTint(-0.1)).toEqual(SUN_TINT_LOW);
    expect(getSunTint(0.9)).toEqual(SUN_TINT_HIGH);
    const morning = getSunTint(0.2);
    expect(morning[2]).toBeGreaterThan(SUN_TINT_LOW[2]);
    expect(morning[2]).toBeLessThan(SUN_TINT_HIGH[2]);
  });
});

describe("moon direction", () => {
  test("a new moon sits with the sun and a full moon opposite it", () => {
    for (const phase of [0, 0.2, 0.5, 0.9]) {
      const sun = getSunDirection(phase);
      const fresh = getMoonDirection(phase, 0);
      const full = getMoonDirection(phase, 0.5);
      for (let i = 0; i < 3; i++) {
        expect(fresh[i]!).toBeCloseTo(sun[i]!);
      }
      expect(full[0]).toBeCloseTo(-sun[0]);
      expect(full[1]).toBeCloseTo(-sun[1]);
    }
  });

  test("a full moon rises at sunset and stands highest at midnight", () => {
    expect(getMoonDirection(0.5, 0.5)[1]).toBeCloseTo(0);
    const midnight = getMoonDirection(0.75, 0.5);
    expect(midnight[1]).toBeGreaterThan(0.7);
  });
});
