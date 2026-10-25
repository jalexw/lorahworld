import { describe, expect, test } from "bun:test";
import { atmosphereHash, atmosphereHash01, seededStream, worldSeed } from "./atmosphere-hash";

describe("the atmosphere's dice", () => {
  test("are deterministic and spread", () => {
    expect(atmosphereHash(1, 2, 3, 4)).toBe(atmosphereHash(1, 2, 3, 4));
    expect(atmosphereHash(1, 2, 3, 4)).not.toBe(atmosphereHash(1, 2, 3, 5));
    let sum = 0;
    for (let i = 0; i < 2000; i++) {
      const x = atmosphereHash01(i, 77);
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x).toBeLessThan(1);
      sum += x;
    }
    expect(sum / 2000).toBeGreaterThan(0.45);
    expect(sum / 2000).toBeLessThan(0.55);
  });

  test("a world's seed is stable and differs by id", () => {
    expect(worldSeed("lorahworld")).toBe(worldSeed("lorahworld"));
    expect(worldSeed("lorahworld")).not.toBe(worldSeed("lorahworld-2"));
  });

  test("a seeded stream repeats from the same seed", () => {
    const a = seededStream(99);
    const b = seededStream(99);
    for (let i = 0; i < 10; i++) {
      expect(a()).toBe(b());
    }
    expect(seededStream(0)()).toBeGreaterThanOrEqual(0);
  });
});
