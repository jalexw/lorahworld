import { describe, expect, it } from "bun:test";
import { birdFloorAt, birdGroundAt, isWaterNear, type IBirdTerrainSamplers } from "./bird-ground";

/** A coast: land (grass, rising) for x < 0, sea (water at 0 over a bed at -3) for x >= 0; nothing past |z| 100. */
export const COAST: IBirdTerrainSamplers = {
  ground: (x) => (x < 0 ? -x * 0.1 : -3),
  water: (x) => (x < 0 ? null : 0),
  surface: (x, z) => (Math.abs(z) > 100 ? null : x < 0 ? (x > -6 ? "SAND" : "GRASS") : "SAND"),
};

describe("bird ground", () => {
  it("reads open water over the sea bed, and the ground's material on land", () => {
    expect(birdGroundAt(COAST, 10, 0)).toBe("water");
    expect(birdGroundAt(COAST, -3, 0)).toBe("SAND");
    expect(birdGroundAt(COAST, -40, 0)).toBe("GRASS");
    expect(birdGroundAt(COAST, -40, 200)).toBeNull();
  });

  it("flies over the water's surface, not the sea bed", () => {
    expect(birdFloorAt(COAST, 10, 0)).toBe(0);
    expect(birdFloorAt(COAST, -40, 0)).toBeCloseTo(4);
    expect(birdFloorAt(COAST, 10, 200)).toBeNull();
  });

  it("knows a beach from a desert", () => {
    expect(isWaterNear(COAST, -10, 0)).toBe(true);
    expect(isWaterNear(COAST, -80, 0)).toBe(false);
  });
});
