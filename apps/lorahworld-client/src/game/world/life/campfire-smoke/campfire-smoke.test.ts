import { describe, expect, it } from "bun:test";
import { createWorldBlock } from "@lorahworld/common/Blocks";
import { blockChunksOf } from "@/stores/block-chunks";
import { selectLoadedCampfireLights } from "@/game/world/blocks/campfire-lights";
import {
  createPlumeSample,
  EMBER_BASE_HEIGHT,
  EMBERS_PER_FIRE,
  sampleEmber,
  sampleSmokePuff,
  SMOKE_BASE_HEIGHT,
  SMOKE_PUFFS_PER_FIRE,
  type IPlumeWind,
} from "./smoke-plume";
import { emberShade, smokeDensity, smokeShade, type TMutableRgb } from "./smoke-shade";
import { MAX_SMOKE_SOURCES, smokeSourcesOf, type ISmokeSource } from "./smoke-sources";

const STILL: IPlumeWind = { x: 1, z: 0, speed: 0, strength: 0 };
const WINDY: IPlumeWind = { x: 1, z: 0, speed: 5, strength: 0.6 };

describe("smoke sources", () => {
  it("are the nearest campfires within sight, standing on their cells' floors", () => {
    const chunks = blockChunksOf([
      createWorldBlock("CAMPFIRE", [0, 2, 0]),
      createWorldBlock("CAMPFIRE", [10, 2, 0]),
      createWorldBlock("CAMPFIRE", [300, 2, 0]),
      createWorldBlock("ROSE", [1, 2, 0]),
    ]);
    const viewer: [number, number, number] = [0, 3, 0];
    const sources = smokeSourcesOf(selectLoadedCampfireLights(chunks, viewer, MAX_SMOKE_SOURCES), viewer);
    expect(sources.map((s) => [s.x, s.y, s.z])).toEqual([
      [0.5, 2, 0.5],
      [10.5, 2, 0.5],
    ]);
    expect(sources[0]!.seed).not.toBe(sources[1]!.seed);
  });
});

const FIRE: ISmokeSource = { key: "0,0,0", x: 0.5, y: 0, z: 0.5, seed: 12345 };

describe("smoke plume", () => {
  it("rises from over the flames, swelling and fading as it goes", () => {
    const sample = createPlumeSample();
    let young = 0;
    let old = 0;
    for (let t = 0; t < 30; t += 0.25) {
      for (let p = 0; p < SMOKE_PUFFS_PER_FIRE; p++) {
        sampleSmokePuff(FIRE, p, t, STILL, sample);
        expect(sample.y).toBeGreaterThanOrEqual(SMOKE_BASE_HEIGHT - 1e-6);
        expect(sample.alpha).toBeGreaterThanOrEqual(0);
        expect(sample.alpha).toBeLessThan(0.5);
        if (sample.age_share < 0.2) young = Math.max(young, sample.size);
        if (sample.age_share > 0.8) old = Math.max(old, sample.size);
        // In still air it stays over the fire
        expect(Math.hypot(sample.x - FIRE.x, sample.z - FIRE.z)).toBeLessThan(0.6);
      }
    }
    expect(old).toBeGreaterThan(young * 2);
  });

  it("leans downwind, more the higher it has risen", () => {
    const still = createPlumeSample();
    const windy = createPlumeSample();
    for (let p = 0; p < SMOKE_PUFFS_PER_FIRE; p++) {
      sampleSmokePuff(FIRE, p, 12, STILL, still);
      sampleSmokePuff(FIRE, p, 12, WINDY, windy);
      expect(windy.x).toBeGreaterThanOrEqual(still.x - 1e-6);
      if (windy.age_share > 0.5) {
        expect(windy.x - still.x).toBeGreaterThan(1);
      }
    }
  });

  it("moves each puff smoothly from frame to frame", () => {
    const a = createPlumeSample();
    const b = createPlumeSample();
    for (let p = 0; p < SMOKE_PUFFS_PER_FIRE; p++) {
      sampleSmokePuff(FIRE, p, 7, WINDY, a);
      sampleSmokePuff(FIRE, p, 7 + 1 / 60, WINDY, b);
      // Unless it just looped back to the fire (and is invisible there)
      if (b.age_share > a.age_share) {
        expect(Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z)).toBeLessThan(0.2);
      }
    }
  });
});

describe("embers", () => {
  it("pop up from the logs now and then, and wink out", () => {
    const sample = createPlumeSample();
    let shown = 0;
    let hidden = 0;
    for (let t = 0; t < 20; t += 0.1) {
      for (let e = 0; e < EMBERS_PER_FIRE; e++) {
        sampleEmber(FIRE, e, t, STILL, sample);
        if (sample.alpha > 0) {
          shown++;
          expect(sample.y).toBeGreaterThanOrEqual(EMBER_BASE_HEIGHT - 1e-6);
          expect(sample.y).toBeLessThan(EMBER_BASE_HEIGHT + 3);
        } else {
          hidden++;
        }
      }
    }
    expect(shown).toBeGreaterThan(hidden * 0.5);
    expect(hidden).toBeGreaterThan(0);
  });
});

describe("smoke shade", () => {
  it("is pale by day, dark by night, and firelit low down at night", () => {
    const day = smokeShade(1, 0.5, [0, 0, 0]);
    const night = smokeShade(0, 0.8, [0, 0, 0]);
    const firelit = smokeShade(0, 0.02, [0, 0, 0]);
    expect(day[0]).toBeGreaterThan(night[0] * 3);
    // Warmer: more red than blue, and brighter than the smoke above
    expect(firelit[0]).toBeGreaterThan(firelit[2]);
    expect(firelit[0]).toBeGreaterThan(night[0]);
  });

  it("thickens in the rain", () => {
    expect(smokeDensity(0)).toBe(1);
    expect(smokeDensity(1)).toBeGreaterThan(1);
  });

  it("cools embers from yellow to red", () => {
    const hot: TMutableRgb = emberShade(0, [0, 0, 0]);
    const cool: TMutableRgb = emberShade(1, [0, 0, 0]);
    expect(hot[1]).toBeGreaterThan(cool[1]);
    expect(cool[0]).toBeGreaterThan(cool[1]);
  });
});
