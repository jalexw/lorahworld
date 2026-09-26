import { describe, expect, it } from "bun:test";
import {
  createSeededRandom,
  hashLatticeSeed,
  integerInRange,
  pickWeighted,
} from "./seeded-random";

describe("seeded random", () => {
  it("replays the same stream for the same seed and a different one otherwise", () => {
    const a = createSeededRandom(42);
    const b = createSeededRandom(42);
    const c = createSeededRandom(43);
    const as = Array.from({ length: 20 }, () => a());
    expect(Array.from({ length: 20 }, () => b())).toEqual(as);
    expect(Array.from({ length: 20 }, () => c())).not.toEqual(as);
    for (const value of as) {
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThan(1);
    }
  });

  it("hashes lattice points into unsigned 32-bit seeds", () => {
    const seed = hashLatticeSeed(7, 3, -4);
    expect(Number.isInteger(seed)).toBe(true);
    expect(seed).toBeGreaterThanOrEqual(0);
    expect(seed).toBeLessThan(2 ** 32);
    expect(hashLatticeSeed(7, 3, -4)).toBe(seed);
    expect(hashLatticeSeed(7, 4, -4)).not.toBe(seed);
  });

  it("spreads a roll uniformly over an inclusive integer range", () => {
    expect(integerInRange([2, 4], 0)).toBe(2);
    expect(integerInRange([2, 4], 0.34)).toBe(3);
    expect(integerInRange([2, 4], 0.999)).toBe(4);
    expect(integerInRange([5, 5], 0.7)).toBe(5);
  });

  it("picks entries in proportion to their weights", () => {
    const entries = [
      { id: "a", weight: 3 },
      { id: "none", weight: 0 },
      { id: "b", weight: 1 },
    ];
    expect(pickWeighted(entries, 0).id).toBe("a");
    expect(pickWeighted(entries, 0.74).id).toBe("a");
    expect(pickWeighted(entries, 0.75).id).toBe("b");
    expect(pickWeighted(entries, 0.9999).id).toBe("b");
    expect(() => pickWeighted([], 0.5)).toThrow();
    expect(() => pickWeighted([{ weight: 0 }], 0.5)).toThrow();
  });
});
