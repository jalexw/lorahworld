import { describe, expect, it } from "bun:test";
import { Matrix4, Vector3 } from "three";
import { createWorldBlock, type WorldBlockDefinition } from "@lorahworld/common/Blocks";
import { blockChunksOf } from "@/stores/block-chunks";
import { butterflyStrength, type TButterflyConditions } from "./butterfly-conditions";
import {
  butterflyHostsOf,
  BUTTERFLY_HOST_CHANCE,
  BUTTERFLY_PERCH_HEIGHT,
  isButterflyHostCell,
  MAX_BUTTERFLIES,
  selectButterflyHosts,
  type IButterflyHost,
} from "./butterfly-hosts";
import { butterflyPerchWeight, createButterflySample, sampleButterfly } from "./butterfly-flight";
import { createButterflyWingScratch, writeButterflyWingMatrices } from "./butterfly-wings";

const NOON: TButterflyConditions = {
  atmosphere: "overworld",
  underwater: false,
  daylight: 1,
  precipitation: 0,
  snow: 0,
  overcast: 0,
  wind: { strength: 0.2 },
};

describe("butterfly conditions", () => {
  it("brings them out by day in fair weather", () => {
    expect(butterflyStrength(NOON)).toBe(1);
    expect(butterflyStrength({ ...NOON, daylight: 0 })).toBe(0);
    expect(butterflyStrength({ ...NOON, overcast: 1 })).toBeCloseTo(0.5);
    expect(butterflyStrength({ ...NOON, atmosphere: "fair" })).toBe(1);
  });

  it("keeps them away in rain, snow, a gale, under water and underground", () => {
    expect(butterflyStrength({ ...NOON, precipitation: 1 })).toBe(0);
    expect(butterflyStrength({ ...NOON, snow: 1 })).toBe(0);
    expect(butterflyStrength({ ...NOON, wind: { strength: 1 } })).toBe(0);
    expect(butterflyStrength({ ...NOON, underwater: true })).toBe(0);
    expect(butterflyStrength({ ...NOON, atmosphere: "cavern" })).toBe(0);
  });
});

/** A field of roses, 30 × 30 cells round the origin. */
function meadow(): WorldBlockDefinition[] {
  const flowers: WorldBlockDefinition[] = [];
  for (let x = -15; x < 15; x++) {
    for (let z = -15; z < 15; z++) {
      flowers.push(createWorldBlock("ROSE", [x, 0, z]));
    }
  }
  return flowers;
}

describe("butterfly hosts", () => {
  it("are about one flower in five, the same ones every time", () => {
    const flowers = meadow();
    const hosts = flowers.filter((f) => isButterflyHostCell(f.position));
    expect(hosts.length / flowers.length).toBeGreaterThan(BUTTERFLY_HOST_CHANCE * 0.7);
    expect(hosts.length / flowers.length).toBeLessThan(BUTTERFLY_HOST_CHANCE * 1.3);
    expect(flowers.filter((f) => isButterflyHostCell(f.position))).toEqual(hosts);
  });

  it("are only flowers", () => {
    const chunks = blockChunksOf([...meadow(), createWorldBlock("STONE", [0, 1, 0])]);
    for (const chunk of chunks.values()) {
      for (const host of butterflyHostsOf(chunk)) {
        expect(host.block_type).toBe("ROSE");
      }
    }
  });

  it("picks the nearest few, perched on the flower heads", () => {
    const hosts = selectButterflyHosts(meadow(), [0, 1, 0], () => 0.2);
    expect(hosts.length).toBe(MAX_BUTTERFLIES);
    const distances = hosts.map((h) => Math.hypot(h.x, h.z));
    expect([...distances].sort((a, b) => a - b)).toEqual(distances);
    for (const host of hosts) {
      expect(host.y).toBeCloseTo(0.2 + BUTTERFLY_PERCH_HEIGHT);
      expect(host.color.length).toBe(3);
    }
    expect(selectButterflyHosts(meadow(), [500, 0, 500], () => 0)).toEqual([]);
  });
});

describe("butterfly flight", () => {
  const host: IButterflyHost = selectButterflyHosts(meadow(), [0, 1, 0], () => 0)[0]!;

  it("settles on its flower for a while in every round, and flies the rest", () => {
    let perched = 0;
    let flying = 0;
    for (let t = 0; t < 60; t += 0.1) {
      const w = butterflyPerchWeight(host, t);
      if (w >= 0.999) perched++;
      if (w <= 0.001) flying++;
    }
    expect(perched).toBeGreaterThan(40);
    expect(flying).toBeGreaterThan(200);
  });

  it("sits on the flower head when perched and stays near it when flying", () => {
    const sample = createButterflySample();
    for (let t = 0; t < 60; t += 0.37) {
      sampleButterfly(host, t, sample);
      if (sample.perched >= 0.999) {
        expect(Math.hypot(sample.x - host.x, sample.y - host.y, sample.z - host.z)).toBeLessThan(0.01);
      }
      expect(Math.hypot(sample.x - host.x, sample.z - host.z)).toBeLessThan(2.6);
      expect(sample.y).toBeGreaterThan(host.y - 0.1);
      expect(sample.y).toBeLessThan(host.y + 1.6);
    }
  });

  it("beats its wings quickly aloft, and moves smoothly frame to frame", () => {
    const flaps: number[] = [];
    let t = 0;
    while (butterflyPerchWeight(host, t) > 0) t += 0.5;
    for (let i = 0; i < 30; i++) {
      flaps.push(sampleButterfly(host, t + i / 60, createButterflySample()).flap);
    }
    expect(Math.max(...flaps) - Math.min(...flaps)).toBeGreaterThan(1);
    const a = sampleButterfly(host, t, createButterflySample());
    const b = sampleButterfly(host, t + 1 / 60, createButterflySample());
    expect(Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z)).toBeLessThan(0.1);
  });
});

describe("butterfly wings", () => {
  it("hinge both wings at the body, raised alike, one on each side", () => {
    const sample = { ...createButterflySample(), x: 3, y: 2, z: 1, yaw: 0, flap: 0.5 };
    const right = new Matrix4();
    const left = new Matrix4();
    writeButterflyWingMatrices(sample, 1, createButterflyWingScratch(), right, left);
    const hinge = new Vector3(0, 0, 0);
    expect(hinge.clone().applyMatrix4(right).toArray()).toEqual([3, 2, 1]);
    const tipRight = new Vector3(0.16, 0, 0).applyMatrix4(right);
    const tipLeft = new Vector3(0.16, 0, 0).applyMatrix4(left);
    expect(tipRight.y).toBeCloseTo(tipLeft.y);
    expect(tipRight.y).toBeGreaterThan(2);
    expect(Math.sign(tipRight.x - 3)).toBe(-Math.sign(tipLeft.x - 3));
    // No mirroring: both keep their handedness, so both are lit the right way round
    expect(right.determinant()).toBeGreaterThan(0);
    expect(left.determinant()).toBeGreaterThan(0);
  });
});
