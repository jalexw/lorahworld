import { describe, expect, it } from "bun:test";
import { BLOCK_TYPES, LEAF_BLOCK_TYPES } from "@lorahworld/common/Blocks";
import { CROP_SOIL_GROUP, CROP_STALK_GROUP } from "../farm-block-appearance";
import {
  BUSH_BLOCK_WEATHER,
  LEAF_BLOCK_WEATHER,
  PLANT_BLOCK_WEATHER,
  SOLID_BLOCK_WEATHER,
  WEATHERPROOF_BLOCK,
  blockWeatherProfile,
} from "./block-weather-profile";

describe("block weather profiles", () => {
  it("gives every block type a profile within range", () => {
    for (const block_type of BLOCK_TYPES) {
      const profile = blockWeatherProfile(block_type);
      expect(profile.lean).toBeGreaterThanOrEqual(0);
      expect(profile.flutter).toBeGreaterThanOrEqual(0);
      expect(profile.phase_by_vertex).toBeGreaterThanOrEqual(0);
      expect(profile.phase_by_vertex).toBeLessThanOrEqual(1);
      expect(profile.wet).toBeGreaterThanOrEqual(0);
      expect(profile.wet).toBeLessThanOrEqual(1);
    }
  });

  it("sways grass and flowers more than bushes, and leaves only rustle", () => {
    expect(blockWeatherProfile("TALL_GRASS")).toBe(PLANT_BLOCK_WEATHER);
    expect(blockWeatherProfile("ROSE")).toBe(PLANT_BLOCK_WEATHER);
    expect(blockWeatherProfile("BUSH")).toBe(BUSH_BLOCK_WEATHER);
    expect(PLANT_BLOCK_WEATHER.lean).toBeGreaterThan(BUSH_BLOCK_WEATHER.lean);
    expect(LEAF_BLOCK_WEATHER.lean).toBeLessThan(BUSH_BLOCK_WEATHER.lean);
    for (const leaves of LEAF_BLOCK_TYPES) {
      expect(blockWeatherProfile(leaves)).toBe(LEAF_BLOCK_WEATHER);
    }
  });

  it("moves every vertex of a leaf cube by where it is, so neighbours never crack apart", () => {
    expect(LEAF_BLOCK_WEATHER.phase_by_vertex).toBe(1);
  });

  it("keeps stone, wood and brick still but soaks them through", () => {
    for (const block_type of ["STONE", "WOOD_LOG", "STONE_BRICKS", "STONE_STAIRS", "CHEST"] as const) {
      const profile = blockWeatherProfile(block_type);
      expect(profile.lean + profile.flutter).toBe(0);
      expect(profile.wet).toBe(1);
    }
  });

  it("leaves ice, portals and a burning campfire dry", () => {
    for (const block_type of ["ICE", "PORTAL", "DUNGEON_PORTAL", "CAMPFIRE", "LANTERN"] as const) {
      expect(blockWeatherProfile(block_type)).toBe(WEATHERPROOF_BLOCK);
    }
  });

  it("sways a crop's stalks over its still soil", () => {
    expect(blockWeatherProfile("WHEAT", CROP_SOIL_GROUP)).toBe(SOLID_BLOCK_WEATHER);
    expect(blockWeatherProfile("WHEAT", CROP_STALK_GROUP).lean).toBeGreaterThan(0);
  });
});
