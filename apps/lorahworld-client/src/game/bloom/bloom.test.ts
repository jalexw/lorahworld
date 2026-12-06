import { describe, expect, test } from "bun:test";
import {
  BLOOM_MAX_LEVELS,
  BLOOM_MIN_LEVEL_SIZE,
  BLOOM_UPSAMPLE_BLEND,
  bloomLevelShares,
  bloomLevelSizes,
} from "./bloom-chain";
import {
  BLOOM_DARK_BELOW_DAYLIGHT,
  BLOOM_DAY_ABOVE_DAYLIGHT,
  BLOOM_LOOK_DARK,
  BLOOM_LOOK_DAY,
  BLOOM_MIN_STRENGTH,
  createBloomLook,
  resolveBloomLook,
} from "./bloom-look";

describe("bloom look", () => {
  test("is the day look in full daylight and the dark look at night", () => {
    expect(resolveBloomLook(1, createBloomLook())).toEqual({ ...BLOOM_LOOK_DAY });
    expect(resolveBloomLook(BLOOM_DAY_ABOVE_DAYLIGHT, createBloomLook())).toEqual({ ...BLOOM_LOOK_DAY });
    expect(resolveBloomLook(0, createBloomLook())).toEqual({ ...BLOOM_LOOK_DARK });
    expect(resolveBloomLook(BLOOM_DARK_BELOW_DAYLIGHT, createBloomLook())).toEqual({ ...BLOOM_LOOK_DARK });
  });

  test("the dark glows more freely than the day: a lower threshold, a stronger glow", () => {
    expect(BLOOM_LOOK_DARK.threshold).toBeLessThan(BLOOM_LOOK_DAY.threshold);
    expect(BLOOM_LOOK_DARK.strength).toBeGreaterThan(BLOOM_LOOK_DAY.strength);
    // By day a sunlit white wall must stay under the threshold's knee
    expect(BLOOM_LOOK_DAY.threshold - BLOOM_LOOK_DAY.knee).toBeGreaterThan(0.8);
    expect(BLOOM_LOOK_DAY.strength).toBeGreaterThan(BLOOM_MIN_STRENGTH);
  });

  test("eases between them through dusk, one way", () => {
    const look = createBloomLook();
    let last = { ...resolveBloomLook(0, look) };
    for (let daylight = 0.05; daylight <= 1; daylight += 0.05) {
      const next = { ...resolveBloomLook(daylight, look) };
      expect(next.threshold).toBeGreaterThanOrEqual(last.threshold);
      expect(next.strength).toBeLessThanOrEqual(last.strength);
      expect(next.knee).toBeLessThanOrEqual(last.knee);
      last = next;
    }
    const dusk = resolveBloomLook((BLOOM_DARK_BELOW_DAYLIGHT + BLOOM_DAY_ABOVE_DAYLIGHT) / 2, look);
    expect(dusk.threshold).toBeCloseTo((BLOOM_LOOK_DARK.threshold + BLOOM_LOOK_DAY.threshold) / 2, 5);
  });

  test("reads a daylight that is not a number as full day, and writes into the object it is given", () => {
    const look = createBloomLook();
    expect(resolveBloomLook(Number.NaN, look)).toBe(look);
    expect(look).toEqual({ ...BLOOM_LOOK_DAY });
  });
});

describe("bloom chain", () => {
  test("halves the frame level by level", () => {
    expect(bloomLevelSizes(1280, 720)).toEqual([
      { width: 640, height: 360 },
      { width: 320, height: 180 },
      { width: 160, height: 90 },
      { width: 80, height: 45 },
      { width: 40, height: 22 },
    ]);
    expect(bloomLevelSizes(3840, 2160)).toHaveLength(BLOOM_MAX_LEVELS);
  });

  test("stops before a level gets too small, but always has one", () => {
    // The third halving would be 12 × 7: too short
    expect(bloomLevelSizes(100, 60)).toEqual([
      { width: 50, height: 30 },
      { width: 25, height: 15 },
    ]);
    expect(BLOOM_MIN_LEVEL_SIZE).toBeGreaterThan(7);
    for (const [width, height] of [[1, 1], [0, 0], [Number.NaN, 300], [5, 2000]] as const) {
      const sizes = bloomLevelSizes(width, height);
      expect(sizes.length).toBeGreaterThanOrEqual(1);
      for (const size of sizes) {
        expect(size.width).toBeGreaterThanOrEqual(1);
        expect(size.height).toBeGreaterThanOrEqual(1);
      }
    }
  });

  test("the levels' shares of the glow sum to one, so an 8-bit chain cannot clip", () => {
    for (let levels = 1; levels <= BLOOM_MAX_LEVELS; levels++) {
      const shares = bloomLevelShares(levels);
      expect(shares).toHaveLength(levels);
      expect(shares.reduce((sum, share) => sum + share, 0)).toBeCloseTo(1, 10);
      for (const share of shares) {
        expect(share).toBeGreaterThan(0);
      }
    }
    expect(bloomLevelShares(1)).toEqual([1]);
    expect(bloomLevelShares(3, 0.5)).toEqual([0.5, 0.25, 0.25]);
    expect(bloomLevelShares(2)[0]).toBeCloseTo(1 - BLOOM_UPSAMPLE_BLEND, 10);
  });
});
