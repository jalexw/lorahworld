import { describe, expect, test } from "bun:test";
import type { TWaterLevelSampler } from "@lorahworld/common/TerrainGeometry";
import { CAMPFIRE_EARSHOT, campfireProximity } from "./campfire-proximity";
import { createNearbyWater, measureNearbyWater, WATER_FAR_DISTANCE, waterNearness } from "./nearby-water";

/** Water at level 0 everywhere x > shore. */
function seaEastOf(shore: number): TWaterLevelSampler {
  return (x: number): number | null => (x > shore ? 0 : null);
}

/** A round pond of a radius at the origin. */
function pond(radius: number): TWaterLevelSampler {
  return (x: number, z: number): number | null => (Math.hypot(x, z) < radius ? 0 : null);
}

describe("measureNearbyWater", () => {
  test("hears nothing far inland", () => {
    const water = measureNearbyWater(seaEastOf(1000), 0, 2, 0);
    expect(water.near).toBe(0);
    expect(water.expanse).toBe(0);
  });

  test("by the sea the water is near and covers much of the surroundings", () => {
    const water = measureNearbyWater(seaEastOf(3), 0, 2, 0);
    expect(water.near).toBeGreaterThan(0.9);
    expect(water.expanse).toBeGreaterThan(0.3);
  });

  test("a pond is near but barely an expanse", () => {
    const water = measureNearbyWater(pond(7), 0, 2, 9);
    expect(water.near).toBeGreaterThan(0.5);
    expect(water.expanse).toBeLessThan(0.2);
  });

  test("high on a cliff over the sea the surf is fainter", () => {
    const beach = measureNearbyWater(seaEastOf(8), 0, 1, 0);
    const cliff = measureNearbyWater(seaEastOf(8), 0, 30, 0);
    expect(cliff.near).toBeLessThan(beach.near);
  });

  test("writes into the result it is given", () => {
    const out = createNearbyWater();
    expect(measureNearbyWater(pond(3), 0, 0, 0, out)).toBe(out);
    expect(out.near).toBe(1);
  });

  test("nearness fades out by the far distance", () => {
    expect(waterNearness(0)).toBe(1);
    expect(waterNearness(WATER_FAR_DISTANCE)).toBe(0);
    expect(waterNearness(Infinity)).toBe(0);
  });
});

describe("campfireProximity", () => {
  test("is full standing at the fire and gone past earshot", () => {
    expect(campfireProximity(0.5)).toBe(1);
    expect(campfireProximity(CAMPFIRE_EARSHOT)).toBe(0);
    expect(campfireProximity(null)).toBe(0);
    expect(campfireProximity(Number.NaN)).toBe(0);
  });

  test("falls away steadily walking off", () => {
    let last = 1.01;
    for (let distance = 0; distance < CAMPFIRE_EARSHOT; distance += 1) {
      const proximity = campfireProximity(distance);
      expect(proximity).toBeLessThanOrEqual(last);
      last = proximity;
    }
    expect(campfireProximity(4)).toBeGreaterThan(0.3);
    expect(campfireProximity(12)).toBeLessThan(0.1);
  });
});
