import { describe, expect, test } from "bun:test";
import type { BufferAttribute } from "three";
import {
  AURORA_AZIMUTH_SPAN,
  AURORA_MAX_ELEVATION,
  AURORA_MIN_ELEVATION,
  createAuroraBandGeometry,
  getAuroraBandDirection,
} from "./aurora-band";
import {
  AURORA_MAX_ACTIVITY,
  AURORA_MIN_ACTIVITY,
  advanceAuroraColdness,
  getAuroraActivity,
  getAuroraVisibility,
  isAuroraGround,
} from "./aurora-visibility";

const DAY = 1_800_000;

describe("the aurora's band", () => {
  test("hangs low over the northern horizon", () => {
    const [x, y, z] = getAuroraBandDirection(0.5, 0);
    expect(x).toBeCloseTo(0);
    expect(z).toBeLessThan(-0.99);
    expect(Math.asin(y)).toBeCloseTo(AURORA_MIN_ELEVATION);
    expect(Math.asin(getAuroraBandDirection(0.5, 1)[1])).toBeCloseTo(AURORA_MAX_ELEVATION);
    // West at the start of the band, east at its end
    expect(getAuroraBandDirection(0, 0.5)[0]).toBeLessThan(0);
    expect(getAuroraBandDirection(1, 0.5)[0]).toBeGreaterThan(0);
    expect(Math.atan2(getAuroraBandDirection(1, 0)[0], -getAuroraBandDirection(1, 0)[2])).toBeCloseTo(
      AURORA_AZIMUTH_SPAN / 2,
    );
  });

  test("is geometry on the unit sphere with uvs and every vertex used", () => {
    const geometry = createAuroraBandGeometry();
    const positions = geometry.getAttribute("position") as BufferAttribute;
    const uvs = geometry.getAttribute("uv") as BufferAttribute;
    expect(uvs.count).toBe(positions.count);
    for (let i = 0; i < positions.count; i++) {
      expect(Math.hypot(positions.getX(i), positions.getY(i), positions.getZ(i))).toBeCloseTo(1);
      expect(positions.getZ(i)).toBeLessThan(0.2);
    }
    const index = geometry.getIndex()!;
    const used = new Set(Array.from(index.array as Uint16Array));
    expect(used.size).toBe(positions.count);
  });
});

describe("when the aurora shows", () => {
  test("over snow and ice, eased in and out", () => {
    expect(isAuroraGround("SNOW")).toBeTrue();
    expect(isAuroraGround("ICE")).toBeTrue();
    expect(isAuroraGround("GRASS")).toBeFalse();
    expect(isAuroraGround(null)).toBeFalse();
    let coldness = 0;
    coldness = advanceAuroraColdness(coldness, "SNOW", 1 / 60);
    expect(coldness).toBeGreaterThan(0);
    expect(coldness).toBeLessThan(0.05);
    for (let i = 0; i < 60 * 20; i++) {
      coldness = advanceAuroraColdness(coldness, "SNOW", 1 / 60);
    }
    expect(coldness).toBeGreaterThan(0.99);
    for (let i = 0; i < 60 * 20; i++) {
      coldness = advanceAuroraColdness(coldness, "GRASS", 1 / 60);
    }
    expect(coldness).toBeLessThan(0.01);
  });

  test("only as much as the stars, the cold, the open sky and tonight allow", () => {
    expect(getAuroraVisibility(1, 1, 0, 1)).toBe(1);
    expect(getAuroraVisibility(0, 1, 0, 1)).toBe(0); // day, or cloud
    expect(getAuroraVisibility(1, 0, 0, 1)).toBe(0); // warm ground
    expect(getAuroraVisibility(1, 1, 1, 1)).toBe(0); // under water
    expect(getAuroraVisibility(0.5, 1, 0, 0.8)).toBeCloseTo(0.4);
  });

  test("is livelier some nights than others, the same all night", () => {
    const seen = new Set<number>();
    for (let night = 1; night < 50; night++) {
      const dusk = getAuroraActivity((night - 0.5) * DAY + 1, DAY, 7);
      const dawn = getAuroraActivity((night - 0.01) * DAY, DAY, 7);
      expect(dawn).toBe(dusk);
      expect(dusk).toBeGreaterThanOrEqual(AURORA_MIN_ACTIVITY);
      expect(dusk).toBeLessThanOrEqual(AURORA_MAX_ACTIVITY);
      seen.add(Math.round(dusk * 20));
    }
    expect(seen.size).toBeGreaterThan(3);
  });
});
