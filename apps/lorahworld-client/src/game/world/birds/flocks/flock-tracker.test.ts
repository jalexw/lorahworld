import { describe, expect, it } from "bun:test";
import type { IBirdConditions } from "../bird-conditions";
import type { IBirdTerrainSamplers } from "../bird-ground";
import { createFlockTracker, MAX_FLOCKS, type IFlockTrackerInput } from "./flock-tracker";
import { FLOCK_GRID } from "./flock-spawns";

const MEADOW: IBirdTerrainSamplers = { ground: () => 2, water: () => null, surface: () => "GRASS" };
const DAY: IBirdConditions = { hidden: false, cavern: false, day: 1, night: 0, roost: 0 };
const START = 40 * FLOCK_GRID.slot_seconds + 60;

function input(now_s: number, overrides: Partial<IFlockTrackerInput> = {}): IFlockTrackerInput {
  return {
    world_seed: 1234,
    now_s,
    dt: 0.1,
    camera_x: 0,
    camera_z: 0,
    view_distance: 120,
    conditions: DAY,
    samplers: MEADOW,
    findNest: () => null,
    ...overrides,
  };
}

/** Run a tracker for some seconds of the world's clock, 10 updates a second. */
function run(tracker = createFlockTracker(), from = START, seconds = 10, overrides: Partial<IFlockTrackerInput> = {}) {
  let flocks = tracker.update(input(from, overrides));
  for (let t = 0.1; t <= seconds; t += 0.1) {
    flocks = tracker.update(input(from + t, overrides));
  }
  return { tracker, flocks };
}

describe("the flock tracker", () => {
  it("fills the sky round the camera with the meadow's flocks, the nearest few", () => {
    const { flocks } = run();
    expect(flocks.length).toBeGreaterThan(0);
    expect(flocks.length).toBeLessThanOrEqual(MAX_FLOCKS);
    for (const flock of flocks) {
      expect(["songbird", "swallow"]).toContain(flock.kind.id);
      expect(flock.presence).toBeGreaterThanOrEqual(0);
      expect(flock.presence).toBeLessThanOrEqual(1);
    }
    // Faded in by now (those at the edge of view, or only just arriving, may not be)
    expect(flocks.some((flock) => flock.presence > 0.9)).toBe(true);
  });

  it("rolls the same flocks for two clients standing together", () => {
    const a = run().flocks.map((flock) => `${flock.spawn.key}:${flock.kind.id}:${flock.birds.length}`);
    const b = run().flocks.map((flock) => `${flock.spawn.key}:${flock.kind.id}:${flock.birds.length}`);
    expect(a.sort()).toEqual(b.sort());
  });

  it("sends every flock away when the rain comes, and gathers none in a cavern", () => {
    const { tracker } = run();
    const { flocks } = run(tracker, START + 10.1, 6, { conditions: { ...DAY, day: 0 } });
    expect(flocks).toHaveLength(0);
    const cavern = run(createFlockTracker(), START, 5, {
      conditions: { ...DAY, cavern: true, day: 0, night: 1 },
    });
    expect(cavern.flocks).toHaveLength(0);
  });

  it("finds a nest for the roosting kinds at dusk", () => {
    const nest = [5, 9, 5] as const;
    const { flocks } = run(createFlockTracker(), START, 3, {
      conditions: { ...DAY, roost: 0.5 },
      findNest: () => nest,
    });
    const songbirds = flocks.filter((flock) => flock.kind.roosts);
    for (const flock of songbirds) {
      expect(flock.nest).toEqual(nest);
      expect(flock.roost).toBe(0.5);
    }
    for (const flock of flocks.filter((flock) => !flock.kind.roosts)) {
      expect(flock.roost).toBe(0);
    }
  });

  it("keeps a flock home once it has settled into its nest", () => {
    const tracker = createFlockTracker();
    const dusk = { conditions: { ...DAY, roost: 1 }, findNest: () => [3, 4, 3] as const };
    const settled = new Set<string>();
    let last = new Map<string, boolean>();
    for (let t = 0; t <= 90; t += 0.1) {
      const flocks = tracker.update(input(START + t, dusk));
      const now = new Map(flocks.map((flock) => [flock.spawn.key, flock.birds.every((bird) => bird.settled)]));
      for (const [key, was_settling] of last) {
        if (!now.has(key) && was_settling) {
          settled.add(key);
        }
      }
      for (const key of now.keys()) {
        expect(settled.has(key)).toBe(false);
      }
      last = now;
    }
    expect(settled.size).toBeGreaterThan(0);
  });

  it("forgets everything on reset", () => {
    const { tracker } = run();
    tracker.reset();
    expect(tracker.update(input(START + 100, { conditions: { ...DAY, day: 0 } }))).toHaveLength(0);
  });
});
