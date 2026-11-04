import { describe, expect, it } from "bun:test";
import { createWorldBlock } from "@lorahworld/common/Blocks";
import { blockChunksOf } from "@/stores/block-chunks";
import {
  FOUNTAIN_BOWL_HEIGHT,
  FOUNTAIN_JET_TOP,
  FOUNTAIN_POOL_HEIGHT,
  FOUNTAIN_POOL_RADIUS,
  FOUNTAIN_SPILL_STREAM_ANGLE,
  FOUNTAIN_SPILL_STREAMS,
} from "@/game/world/blocks/fountain-block-profile";
import { MAX_FOUNTAIN_SPRAY_SOURCES, selectLoadedFountainSources, type IFountainSource } from "./fountain-sources";
import {
  createSpraySample,
  JET_DROPS_PER_FOUNTAIN,
  jetDropFlight,
  sampleJetDrop,
  sampleSplash,
  sampleSpillDrop,
  SPILL_DROPS_PER_FOUNTAIN,
  SPLASHES_PER_FOUNTAIN,
  sprayShade,
  type ISprayWind,
} from "./spray-plume";
import { createSprayTracker } from "./spray-tracker";

const STILL: ISprayWind = { x: 1, z: 0, speed: 0 };
const WINDY: ISprayWind = { x: 1, z: 0, speed: 6 };
const FOUNTAIN: IFountainSource = { key: "0,2,0", x: 0.5, y: 2, z: 0.5, seed: 4242 };

describe("fountain sources", () => {
  it("are the nearest fountains within sight, on their cells' floors, each seeded apart", () => {
    const chunks = blockChunksOf([
      createWorldBlock("FOUNTAIN", [0, 2, 0]),
      createWorldBlock("FOUNTAIN", [12, 2, 0]),
      createWorldBlock("FOUNTAIN", [400, 2, 0]),
      createWorldBlock("STILL_WATER", [1, 2, 0]),
    ]);
    const sources = selectLoadedFountainSources(chunks, [0, 3, 0]);
    expect(sources.map((s) => [s.x, s.y, s.z])).toEqual([
      [0.5, 2, 0.5],
      [12.5, 2, 0.5],
    ]);
    expect(sources[0]!.seed).not.toBe(sources[1]!.seed);
  });

  it("are at most a handful at once, the nearest", () => {
    const chunks = blockChunksOf(
      Array.from({ length: 12 }, (_, i) => createWorldBlock("FOUNTAIN", [i * 2, 0, 0])),
    );
    const sources = selectLoadedFountainSources(chunks, [30, 0, 0]);
    expect(sources).toHaveLength(MAX_FOUNTAIN_SPRAY_SOURCES);
    expect(sources[0]!.x).toBe(22.5);
  });

  it("fade in once picked", () => {
    const tracker = createSprayTracker();
    const chunks = blockChunksOf([createWorldBlock("FOUNTAIN", [0, 0, 0])]);
    tracker.update(chunks, 0, 1, 0, 0);
    expect(tracker.sources.entries).toHaveLength(1);
    for (let i = 0; i < 40; i++) {
      tracker.update(chunks, 0, 1, 0, 0.1);
    }
    expect(tracker.sources.entries[0]!.presence).toBe(1);
  });
});

describe("the spray", () => {
  it("throws the jet up over the spout and lets it fall back into the bowl or the pool, never out of the basin in still air", () => {
    const sample = createSpraySample();
    let highest = -Infinity;
    for (let t = 0; t < 20; t += 0.05) {
      for (let d = 0; d < JET_DROPS_PER_FOUNTAIN; d++) {
        sampleJetDrop(FOUNTAIN, d, t, STILL, sample);
        if (sample.alpha <= 0) continue;
        highest = Math.max(highest, sample.y - FOUNTAIN.y);
        expect(sample.y - FOUNTAIN.y).toBeGreaterThanOrEqual(FOUNTAIN_POOL_HEIGHT - 1e-6);
        expect(Math.hypot(sample.x - FOUNTAIN.x, sample.z - FOUNTAIN.z)).toBeLessThan(FOUNTAIN_POOL_RADIUS);
      }
    }
    expect(highest).toBeGreaterThan(FOUNTAIN_JET_TOP + 0.15);
  });

  it("lands some drops in the bowl and carries others on to the pool", () => {
    const seconds = Array.from({ length: JET_DROPS_PER_FOUNTAIN }, (_, d) => jetDropFlight(FOUNTAIN, d));
    const to = (flight: (typeof seconds)[number]): number =>
      FOUNTAIN_JET_TOP + flight.up * flight.seconds - 2.75 * flight.seconds * flight.seconds;
    expect(seconds.some((flight) => Math.abs(to(flight) - FOUNTAIN_BOWL_HEIGHT) < 1e-6)).toBe(true);
    expect(seconds.some((flight) => Math.abs(to(flight) - FOUNTAIN_POOL_HEIGHT) < 1e-6)).toBe(true);
  });

  it("leans the falling drops downwind in a wind", () => {
    const still = createSpraySample();
    const windy = createSpraySample();
    let lean = 0;
    for (let d = 0; d < JET_DROPS_PER_FOUNTAIN; d++) {
      sampleJetDrop(FOUNTAIN, d, 3.3, STILL, still);
      sampleJetDrop(FOUNTAIN, d, 3.3, WINDY, windy);
      lean += windy.x - still.x;
      expect(windy.y).toBeCloseTo(still.y, 9);
    }
    expect(lean).toBeGreaterThan(0);
  });

  it("slides the spill drops down the streams, never between them", () => {
    const sample = createSpraySample();
    const width = FOUNTAIN_SPILL_STREAM_ANGLE;
    for (let t = 0; t < 10; t += 0.07) {
      for (let d = 0; d < SPILL_DROPS_PER_FOUNTAIN; d++) {
        sampleSpillDrop(FOUNTAIN, d, t, sample);
        const angle = (Math.atan2(sample.z - FOUNTAIN.z, sample.x - FOUNTAIN.x) + Math.PI * 2) % (Math.PI * 2);
        const into = angle % ((Math.PI * 2) / FOUNTAIN_SPILL_STREAMS);
        expect(into).toBeLessThanOrEqual(width + 1e-9);
      }
    }
  });

  it("slides the spill down from the bowl's lip to the pool, and splashes on the pool", () => {
    const sample = createSpraySample();
    for (let t = 0; t < 10; t += 0.03) {
      for (let d = 0; d < SPILL_DROPS_PER_FOUNTAIN; d++) {
        sampleSpillDrop(FOUNTAIN, d, t, sample);
        expect(sample.y - FOUNTAIN.y).toBeGreaterThanOrEqual(FOUNTAIN_POOL_HEIGHT - 1e-6);
        expect(sample.y - FOUNTAIN.y).toBeLessThanOrEqual(FOUNTAIN_BOWL_HEIGHT + 0.05);
      }
      for (let d = 0; d < SPLASHES_PER_FOUNTAIN; d++) {
        sampleSplash(FOUNTAIN, d, t, sample);
        if (sample.alpha <= 0) continue;
        expect(sample.y - FOUNTAIN.y).toBeGreaterThanOrEqual(FOUNTAIN_POOL_HEIGHT - 1e-6);
        expect(Math.hypot(sample.x - FOUNTAIN.x, sample.z - FOUNTAIN.z)).toBeLessThan(FOUNTAIN_POOL_RADIUS);
      }
    }
  });

  it("glints white by day and moonlit blue by night", () => {
    const day = sprayShade(1, [0, 0, 0]);
    const night = sprayShade(0, [0, 0, 0]);
    expect(day[0]).toBeGreaterThan(night[0]);
    expect(night[2]).toBeGreaterThan(night[0]);
  });
});
