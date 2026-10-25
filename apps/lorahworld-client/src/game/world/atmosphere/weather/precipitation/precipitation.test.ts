import { describe, expect, test } from "bun:test";
import {
  advancePrecipitationDrift,
  getPrecipitationOffset,
  wrapCameraToBox,
  wrapToSpan,
  type IPrecipitationBox,
  type IVec3,
} from "./precipitation-box";
import { seededPhases, seededUnitPositions } from "./precipitation-field";
import {
  easePrecipitationExposure,
  getPrecipitationLight,
  getStorminess,
  RAIN_MAX_STREAKS,
  RAIN_STREAK_LENGTH,
  RAIN_STREAKS_PER_INTENSITY,
  resolveRainLook,
  resolveSnowLook,
  SNOW_MAX_FLAKES,
  type IRainLook,
  type ISnowLook,
} from "./precipitation-look";

const BOX: IPrecipitationBox = { half_extent: 10, top: 12, bottom: -4 };

function rain(precipitation: number, snow: number = 0, exposure: number = 1): IRainLook {
  return resolveRainLook(precipitation, snow, exposure, { count: 0, opacity: 0, streak_length: 0, fall_speed: 0 });
}

function snowfall(precipitation: number, snow: number = 1, exposure: number = 1): ISnowLook {
  return resolveSnowLook(precipitation, snow, exposure, { count: 0, opacity: 0, fall_speed: 0 });
}

describe("precipitation box", () => {
  test("wraps into a span, whatever the sign", () => {
    expect(wrapToSpan(5, 20)).toBe(5);
    expect(wrapToSpan(-5, 20)).toBe(15);
    expect(wrapToSpan(45, 20)).toBe(5);
    expect(wrapToSpan(Number.NaN, 20)).toBe(0);
  });

  test("drifts with the fall and the wind, wrapped to the tile", () => {
    const drift: IVec3 = { x: 0, y: 0, z: 0 };
    advancePrecipitationDrift(drift, { x: 3, y: -22, z: -1 }, 0.5, BOX);
    expect(drift.x).toBeCloseTo(1.5);
    expect(drift.y).toBeCloseTo(16 - 11);
    expect(drift.z).toBeCloseTo(19.5);
    advancePrecipitationDrift(drift, { x: 3, y: -22, z: -1 }, 1e6, BOX);
    expect(drift.x).toBeGreaterThanOrEqual(0);
    expect(drift.x).toBeLessThan(20);
  });

  test("keeps every particle inside the box round the camera", () => {
    const units = seededUnitPositions(200, 7);
    const drift: IVec3 = { x: 13.2, y: 5.1, z: 2.9 };
    const camera = wrapCameraToBox({ x: 12_345.6, y: 31.2, z: -9_876.5 }, BOX, { x: 0, y: 0, z: 0 });
    for (let i = 0; i < 200; i++) {
      const offset = getPrecipitationOffset(
        { x: units[i * 3]!, y: units[i * 3 + 1]!, z: units[i * 3 + 2]! },
        drift,
        camera,
        BOX,
      );
      expect(Math.abs(offset.x)).toBeLessThanOrEqual(10);
      expect(Math.abs(offset.z)).toBeLessThanOrEqual(10);
      expect(offset.y).toBeGreaterThanOrEqual(-4);
      expect(offset.y).toBeLessThan(12);
    }
  });

  test("leaves particles where they are in the world as the camera moves", () => {
    // A camera step of one unit east shows the same drop one unit further west
    const unit = { x: 0.3, y: 0.5, z: 0.7 };
    const drift: IVec3 = { x: 0, y: 0, z: 0 };
    const a = getPrecipitationOffset(unit, drift, wrapCameraToBox({ x: 100, y: 0, z: 0 }, BOX, { x: 0, y: 0, z: 0 }), BOX);
    const b = getPrecipitationOffset(unit, drift, wrapCameraToBox({ x: 101, y: 0, z: 0 }, BOX, { x: 0, y: 0, z: 0 }), BOX);
    expect(b.x).toBeCloseTo(a.x - 1);
    expect(b.z).toBeCloseTo(a.z);
  });
});

describe("precipitation field", () => {
  test("is seeded, in the unit cube, and differs between seeds", () => {
    const a = seededUnitPositions(100, 3);
    expect(a).toEqual(seededUnitPositions(100, 3));
    expect(a).not.toEqual(seededUnitPositions(100, 4));
    expect(a.length).toBe(300);
    expect(Math.min(...a)).toBeGreaterThanOrEqual(0);
    expect(Math.max(...a)).toBeLessThan(1);
    expect(seededPhases(10, 3).length).toBe(10);
  });
});

describe("precipitation look", () => {
  test("rains nothing when dry, ordinary rain at 1 and more, longer, faster in a storm", () => {
    expect(rain(0).count).toBe(0);
    expect(rain(0).opacity).toBe(0);
    const ordinary = rain(1);
    expect(ordinary.count).toBe(RAIN_STREAKS_PER_INTENSITY);
    expect(ordinary.streak_length).toBe(RAIN_STREAK_LENGTH);
    const storm = rain(1.6);
    expect(storm.count).toBeGreaterThan(ordinary.count);
    expect(storm.count).toBeLessThanOrEqual(RAIN_MAX_STREAKS);
    expect(storm.streak_length).toBeGreaterThan(ordinary.streak_length);
    expect(storm.fall_speed).toBeGreaterThan(ordinary.fall_speed);
    expect(storm.opacity).toBeGreaterThan(ordinary.opacity);
  });

  test("eases in with the precipitation", () => {
    expect(rain(0.3).count).toBeLessThan(rain(0.6).count);
    expect(rain(0.3).opacity).toBeLessThan(rain(0.6).opacity);
  });

  test("crossfades rain into snow", () => {
    expect(snowfall(1, 0).count).toBe(0);
    expect(rain(1, 1).count).toBe(0);
    expect(rain(1, 0.5).count).toBeGreaterThan(0);
    expect(snowfall(1, 0.5).count).toBeGreaterThan(0);
    expect(snowfall(1.6).count).toBeLessThanOrEqual(SNOW_MAX_FLAKES);
    expect(snowfall(1.6).fall_speed).toBeGreaterThan(snowfall(1).fall_speed);
    expect(snowfall(1).fall_speed).toBeLessThan(rain(1).fall_speed / 5);
  });

  test("stops under cover and under water, fading quickly", () => {
    expect(rain(1, 0, 0).count).toBe(0);
    expect(snowfall(1, 1, 0).count).toBe(0);
    let exposure = 1;
    for (let frame = 0; frame < 30; frame++) {
      exposure = easePrecipitationExposure(exposure, true, false, 1 / 60);
    }
    expect(exposure).toBeLessThan(0.1);
    for (let frame = 0; frame < 30; frame++) {
      exposure = easePrecipitationExposure(exposure, false, false, 1 / 60);
    }
    expect(exposure).toBeGreaterThan(0.9);
    expect(easePrecipitationExposure(1, false, true, 1)).toBeLessThan(0.01);
  });

  test("measures storminess between ordinary rain and a storm", () => {
    expect(getStorminess(0.5)).toBe(0);
    expect(getStorminess(1)).toBe(0);
    expect(getStorminess(1.6)).toBe(1);
  });

  test("is lit by the scene, dim at night and lit up by lightning", () => {
    const day = getPrecipitationLight(0.8, 1, 0);
    const night = getPrecipitationLight(0.15, 0.08, 0);
    expect(day).toBeGreaterThan(night * 2);
    expect(getPrecipitationLight(0.15, 0.08, 1)).toBeGreaterThan(day);
  });
});
