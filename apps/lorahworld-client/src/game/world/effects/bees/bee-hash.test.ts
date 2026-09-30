import { describe, expect, it } from "bun:test";
import { beeHash, beeHash01, beeHiveSeed } from "./bee-hash";

describe("bee hash", () => {
  it("is deterministic", () => {
    expect(beeHash(1, 2, 3, 4)).toBe(beeHash(1, 2, 3, 4));
    expect(beeHiveSeed([4, 9, -2])).toBe(beeHiveSeed([4, 9, -2]));
  });

  it("changes with every argument", () => {
    const base: number = beeHash(1, 2, 3, 4);
    expect(beeHash(0, 2, 3, 4)).not.toBe(base);
    expect(beeHash(1, 0, 3, 4)).not.toBe(base);
    expect(beeHash(1, 2, 0, 4)).not.toBe(base);
    expect(beeHash(1, 2, 3, 0)).not.toBe(base);
    expect(beeHiveSeed([1, 0, 0])).not.toBe(beeHiveSeed([0, 0, 1]));
  });

  it("spreads fractions over [0, 1)", () => {
    let low = 0;
    for (let i = 0; i < 1000; i++) {
      const value: number = beeHash01(7, i, -i, 3);
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThan(1);
      if (value < 0.5) {
        low++;
      }
    }
    expect(low).toBeGreaterThan(400);
    expect(low).toBeLessThan(600);
  });
});
