import { describe, expect, test } from "bun:test";
import { createSeededRandom } from "../shared/effect-seed";
import {
  DEFAULT_LIGHTNING_BOLT,
  buildLightningBolt,
  lightningFlash,
} from "./lightning-bolt";

describe("lightning bolt", () => {
  test("the trunk falls from the sky to exactly the struck point, kinking on the way", () => {
    const { trunk } = buildLightningBolt(createSeededRandom(3));
    expect(trunk).toHaveLength(DEFAULT_LIGHTNING_BOLT.segments + 1);
    expect(trunk[0]![1]).toBeCloseTo(DEFAULT_LIGHTNING_BOLT.height);
    expect(trunk.at(-1)).toEqual([0, 0, 0]);
    for (let index = 1; index < trunk.length; index++) {
      // Always downward, never further aside than the jitter allows
      expect(trunk[index]![1]).toBeLessThan(trunk[index - 1]![1]);
      expect(Math.abs(trunk[index]![0])).toBeLessThanOrEqual(DEFAULT_LIGHTNING_BOLT.jitter);
      expect(Math.abs(trunk[index]![2])).toBeLessThanOrEqual(DEFAULT_LIGHTNING_BOLT.jitter);
    }
    const strays = trunk.some((point) => Math.abs(point[0]) > 0.05 || Math.abs(point[2]) > 0.05);
    expect(strays).toBe(true);
  });

  test("forks split off the trunk and run downward", () => {
    const { trunk, forks } = buildLightningBolt(createSeededRandom(9));
    expect(forks).toHaveLength(DEFAULT_LIGHTNING_BOLT.fork_count);
    for (const fork of forks) {
      expect(trunk.some((point) => point.join() === fork[0]!.join())).toBe(true);
      expect(fork.at(-1)![1]).toBeLessThan(fork[0]![1]);
    }
  });

  test("the same seed forks the same bolt", () => {
    expect(buildLightningBolt(createSeededRandom(5))).toEqual(buildLightningBolt(createSeededRandom(5)));
  });

  test("the flash strikes twice then dies away", () => {
    expect(lightningFlash(50, 800)).toBe(1);
    expect(lightningFlash(140, 800)).toBeLessThan(0.5);
    expect(lightningFlash(200, 800)).toBe(1);
    expect(lightningFlash(400, 800)).toBeLessThan(0.6);
    expect(lightningFlash(700, 800)).toBeLessThan(lightningFlash(400, 800));
    expect(lightningFlash(800, 800)).toBe(0);
    expect(lightningFlash(-5, 800)).toBe(0);
  });
});
