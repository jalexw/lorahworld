import { describe, expect, test } from "bun:test";
import { createSeededRandom, seedFraction, seedFromString } from "./effect-seed";

describe("effect seeds", () => {
  test("a string always hashes the same, and different ids differ", () => {
    expect(seedFromString("effect-1")).toBe(seedFromString("effect-1"));
    expect(seedFromString("effect-1")).not.toBe(seedFromString("effect-2"));
    const fraction = seedFraction("mob-7");
    expect(fraction).toBeGreaterThanOrEqual(0);
    expect(fraction).toBeLessThan(1);
  });

  test("a seeded generator deals the same fractions in [0, 1) for a seed", () => {
    const first = createSeededRandom(42);
    const second = createSeededRandom(42);
    const dealt: number[] = Array.from({ length: 50 }, () => first());
    expect(Array.from({ length: 50 }, () => second())).toEqual(dealt);
    for (const value of dealt) {
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThan(1);
    }
    // Not stuck on one value
    expect(new Set(dealt).size).toBeGreaterThan(40);
    expect(createSeededRandom(43)()).not.toBe(createSeededRandom(42)());
  });
});
