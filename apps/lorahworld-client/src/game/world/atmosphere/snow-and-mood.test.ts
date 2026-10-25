import { describe, expect, test } from "bun:test";
import { TERRAIN_TYPES } from "@lorahworld/common/Terrain";
import { SNOW_LINE_FULL_HEIGHT, SNOW_LINE_START_HEIGHT, resolveSnowFraction } from "./snow-fraction";
import { NEUTRAL_GROUND_MOOD, getGroundMood } from "./ground-mood";

describe("snow or rain", () => {
  test("snows over snowfields and ice, rains over grass in the lowlands", () => {
    expect(resolveSnowFraction("SNOW", 0)).toBe(1);
    expect(resolveSnowFraction("ICE", -1)).toBe(1);
    expect(resolveSnowFraction("GRASS", 2)).toBe(0);
    expect(resolveSnowFraction(null, Number.NaN)).toBe(0);
  });

  test("turns to snow over the snow line whatever the ground", () => {
    expect(resolveSnowFraction("STONE", SNOW_LINE_START_HEIGHT)).toBe(0);
    expect(resolveSnowFraction("STONE", SNOW_LINE_FULL_HEIGHT)).toBe(1);
    const between = resolveSnowFraction("STONE", (SNOW_LINE_START_HEIGHT + SNOW_LINE_FULL_HEIGHT) / 2);
    expect(between).toBeGreaterThan(0);
    expect(between).toBeLessThan(1);
  });
});

describe("the ground's mood", () => {
  test("every mood is in range and grass and the off-terrain void are neutral", () => {
    for (const type of TERRAIN_TYPES) {
      const mood = getGroundMood(type);
      expect(mood.strength).toBeGreaterThanOrEqual(0);
      expect(mood.strength).toBeLessThanOrEqual(1);
      expect(mood.fog_scale).toBeGreaterThan(0);
      expect(mood.fog_scale).toBeLessThanOrEqual(1);
      expect(mood.tint).toMatch(/^#[0-9a-f]{6}$/i);
    }
    expect(getGroundMood("GRASS")).toBe(NEUTRAL_GROUND_MOOD);
    expect(getGroundMood(null)).toBe(NEUTRAL_GROUND_MOOD);
  });

  test("the dead forest's murk is thicker than the desert's haze", () => {
    expect(getGroundMood("DIRT").fog_scale).toBeLessThan(getGroundMood("SAND").fog_scale);
  });
});
