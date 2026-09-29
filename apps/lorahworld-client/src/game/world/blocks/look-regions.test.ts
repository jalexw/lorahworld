import { describe, expect, it } from "bun:test";
import { LOOK_REGION_SIZE, lookRegionRoll, lookRegionVariant } from "./look-regions";

describe("look regions", () => {
  it("rolls in [0, 1), the same every time for a cell", () => {
    for (let x = -30; x < 30; x += 7) {
      for (let z = -30; z < 30; z += 5) {
        const roll = lookRegionRoll(x, z, 3);
        expect(roll).toBeGreaterThanOrEqual(0);
        expect(roll).toBeLessThan(1);
        expect(lookRegionRoll(x, z, 3)).toBe(roll);
      }
    }
  });

  it("gives neighbouring cells the same look far more often than not", () => {
    let same = 0;
    let pairs = 0;
    for (let x = -60; x < 60; x++) {
      for (let z = -60; z < 60; z++) {
        pairs++;
        if (lookRegionVariant(x, z, 1, 4) === lookRegionVariant(x + 1, z, 1, 4)) same++;
      }
    }
    // Independent per-cell rolls would agree a quarter of the time
    expect(same / pairs).toBeGreaterThan(0.75);
  });

  it("forms regions about the size of the seed squares, every look among them", () => {
    const regions = new Set<number>();
    const seen = new Set<number>();
    for (let x = 0; x < LOOK_REGION_SIZE * 12; x++) {
      for (let z = 0; z < LOOK_REGION_SIZE * 12; z++) {
        regions.add(lookRegionRoll(x, z, 0));
        seen.add(lookRegionVariant(x, z, 0, 4));
      }
    }
    // Roughly one region per square (a few along the border belong to seeds outside)
    expect(regions.size).toBeGreaterThan(100);
    expect(regions.size).toBeLessThan(200);
    expect(seen.size).toBe(4);
  });

  it("decorrelates block types by salt", () => {
    let differ = 0;
    for (let x = 0; x < 200; x += 3) {
      if (lookRegionVariant(x, x, 1, 3) !== lookRegionVariant(x, x, 2, 3)) differ++;
    }
    expect(differ).toBeGreaterThan(20);
  });

  it("has a single look for a single-looked type", () => {
    expect(lookRegionVariant(5, 9, 0, 1)).toBe(0);
  });
});
