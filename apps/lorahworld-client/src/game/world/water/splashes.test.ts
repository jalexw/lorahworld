import { describe, expect, it } from "bun:test";
import {
  createSplashTracker,
  SPLASH_STROKE_INTERVAL_SECONDS,
  SPLASH_WADE_INTERVAL_SECONDS,
  trackSplashes,
} from "./splashes";
import {
  MAX_SPLASH_DROPLETS,
  spawnSplashDroplets,
  stepSplashDroplets,
  type ISplashDroplet,
} from "./splash-particles";
import {
  createWaterRippleBuffer,
  MAX_WATER_RIPPLES,
  pushWaterRipple,
  WATER_RIPPLE_LIFETIME_SECONDS,
  writeWaterRippleUniform,
} from "./water-ripples";

// Water at 0 over x < 0; dry land beyond
const sampleWater = (x: number): number | null => (x < 0 ? 0 : null);

describe("trackSplashes", () => {
  it("splashes once as a body plunges in from above", () => {
    const tracker = createSplashTracker();
    const dt = 1 / 60;
    expect(trackSplashes(tracker, [{ id: "a", position: [-5, 0.3, 0] }], sampleWater, 0, dt)).toEqual([]);
    const splashes = trackSplashes(tracker, [{ id: "a", position: [-5, -0.1, 0] }], sampleWater, dt, dt);
    expect(splashes).toHaveLength(1);
    expect(splashes[0]).toMatchObject({ id: "a", kind: "plunge", level: 0 });
    expect(splashes[0]!.strength).toBeGreaterThan(0);
    expect(trackSplashes(tracker, [{ id: "a", position: [-5, -0.4, 0] }], sampleWater, dt * 2, dt)).toEqual([]);
  });

  it("splashes every so often as a body wades, never on dry land or when still", () => {
    const tracker = createSplashTracker();
    const dt = 1 / 60;
    let wades = 0;
    for (let frame = 0; frame < 120; frame++) {
      const x = -10 + frame * 0.08; // 4.8 units a second through the shallows
      wades += trackSplashes(tracker, [{ id: "w", position: [x, -0.5, 0] }], sampleWater, frame * dt, dt).length;
    }
    expect(wades).toBeGreaterThanOrEqual(Math.floor(2 / SPLASH_WADE_INTERVAL_SECONDS) - 1);
    expect(wades).toBeLessThanOrEqual(Math.ceil(2 / SPLASH_WADE_INTERVAL_SECONDS) + 1);
    const still = createSplashTracker();
    let quiet = 0;
    for (let frame = 0; frame < 60; frame++) {
      quiet += trackSplashes(still, [{ id: "s", position: [-3, -0.5, 0] }], sampleWater, frame * dt, dt).length;
      quiet += trackSplashes(still, [{ id: "d", position: [3 + frame * 0.1, 1, 0] }], sampleWater, frame * dt, dt).length;
    }
    expect(quiet).toBe(0);
  });

  it("splashes with a swimmer's strokes, never wading, and not while diving or treading water", () => {
    const tracker = createSplashTracker();
    const dt = 1 / 60;
    const kinds: string[] = [];
    for (let frame = 0; frame < 120; frame++) {
      const x = -20 + frame * 0.065; // swimming along at 3.9 a second
      for (const splash of trackSplashes(
        tracker,
        [{ id: "s", position: [x, -1.7, 0], swimming: true }],
        sampleWater,
        frame * dt,
        dt,
      )) {
        kinds.push(splash.kind);
      }
    }
    expect(new Set(kinds)).toEqual(new Set(["stroke"]));
    expect(kinds.length).toBeGreaterThanOrEqual(Math.floor(2 / SPLASH_STROKE_INTERVAL_SECONDS) - 1);
    expect(kinds.length).toBeLessThanOrEqual(Math.ceil(2 / SPLASH_STROKE_INTERVAL_SECONDS) + 1);
    const quiet = createSplashTracker();
    let splashes = 0;
    for (let frame = 0; frame < 60; frame++) {
      // Diving along deep under, and treading water on the spot
      splashes += trackSplashes(quiet, [{ id: "d", position: [-20 + frame * 0.065, -5, 0], swimming: true }], sampleWater, frame * dt, dt).length;
      splashes += trackSplashes(quiet, [{ id: "t", position: [-8, -1.7, 0], swimming: true }], sampleWater, frame * dt, dt).length;
    }
    expect(splashes).toBe(0);
  });
});

describe("splash droplets", () => {
  it("fly up and fall back into the water, the pool never overflowing", () => {
    const droplets: ISplashDroplet[] = [];
    let seed = 1;
    const random = (): number => (seed = (seed * 16807) % 2147483647) / 2147483647;
    spawnSplashDroplets(droplets, { id: "a", kind: "plunge", x: 0, z: 0, level: 0, strength: 1 }, random);
    expect(droplets.length).toBeGreaterThan(20);
    stepSplashDroplets(droplets, 0.1);
    expect(Math.max(...droplets.map((d) => d.y))).toBeGreaterThan(0.1);
    for (let i = 0; i < 40; i++) {
      stepSplashDroplets(droplets, 1 / 30);
    }
    expect(droplets).toHaveLength(0);
    for (let i = 0; i < 30; i++) {
      spawnSplashDroplets(droplets, { id: "a", kind: "plunge", x: 0, z: 0, level: 0, strength: 1 }, random);
    }
    expect(droplets).toHaveLength(MAX_SPLASH_DROPLETS);
  });
});

describe("water ripples", () => {
  it("keep the newest ripples and write only the live ones", () => {
    const buffer = createWaterRippleBuffer();
    for (let i = 0; i < MAX_WATER_RIPPLES + 3; i++) {
      pushWaterRipple(buffer, { x: i, z: 0, start: i * 0.1, strength: 1 });
    }
    expect(buffer.ripples).toHaveLength(MAX_WATER_RIPPLES);
    expect(buffer.ripples.map((r) => r.x)).toContain(MAX_WATER_RIPPLES + 2);
    expect(buffer.ripples.map((r) => r.x)).not.toContain(0);
    const out = new Float32Array(MAX_WATER_RIPPLES * 4);
    writeWaterRippleUniform(buffer, MAX_WATER_RIPPLES * 0.1 + WATER_RIPPLE_LIFETIME_SECONDS - 0.05, out);
    const live = [...Array(MAX_WATER_RIPPLES).keys()].filter((slot) => out[slot * 4 + 3]! > 0);
    expect(live.length).toBeGreaterThan(0);
    expect(live.length).toBeLessThan(MAX_WATER_RIPPLES);
  });
});
