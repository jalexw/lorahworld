import { describe, expect, test } from "bun:test";
import { BufferAttribute } from "three";
import { getLightningStrikeInSlot, LIGHTNING_FLASH_MS, type ILightningStrike } from "../../lightning";
import {
  createLightningStrikeTracker,
  getFlashingLightningStrike,
  MAX_LIGHTNING_CATCH_UP_MS,
  takeNewLightningStrikes,
} from "./lightning-strike-tracker";
import { buildLightningBoltShape, MAX_LIGHTNING_BOLT_SEGMENTS } from "./lightning-bolt-shape";
import { createLightningBoltGeometry, writeLightningBoltGeometry } from "./lightning-bolt-geometry";
import {
  getLightningBoltIntensity,
  getLightningBoltWidth,
  getLightningFootHeight,
  LIGHTNING_FOOT_DEPTH,
} from "./lightning-bolt-look";

const RATE = 30;
const SEED = 1234;

/** The first strike at or after a slot. */
function firstStrikeFrom(slot: number): ILightningStrike {
  for (let s = slot; ; s++) {
    const strike = getLightningStrikeInSlot(s, RATE, SEED);
    if (strike) {
      return strike;
    }
  }
}

describe("lightning strike tracker", () => {
  test("starts each strike exactly once, frame by frame", () => {
    const tracker = createLightningStrikeTracker();
    const seen: number[] = [];
    for (let t = 0; t <= 120_000; t += 16) {
      for (const strike of takeNewLightningStrikes(tracker, t, RATE, SEED)) {
        seen.push(strike.slot);
      }
    }
    expect(seen.length).toBeGreaterThan(20);
    expect(new Set(seen).size).toBe(seen.length);
    const expected = [];
    for (let slot = 0; slot <= 120; slot++) {
      const strike = getLightningStrikeInSlot(slot, RATE, SEED);
      if (strike && strike.at_ms > 0 && strike.at_ms <= 120_000) {
        expected.push(slot);
      }
    }
    expect(seen).toEqual(expected);
  });

  test("replays nothing on the first look, after a jump or with the clock going back", () => {
    const tracker = createLightningStrikeTracker();
    expect(takeNewLightningStrikes(tracker, 500_000, RATE, SEED)).toEqual([]);
    expect(takeNewLightningStrikes(tracker, 500_000 + MAX_LIGHTNING_CATCH_UP_MS + 1_000, RATE, SEED)).toEqual([]);
    expect(takeNewLightningStrikes(tracker, 100, RATE, SEED)).toEqual([]);
    expect(tracker.last_ms).toBe(100);
  });

  test("starts nothing without a storm", () => {
    const tracker = createLightningStrikeTracker();
    takeNewLightningStrikes(tracker, 0, 0, SEED);
    expect(takeNewLightningStrikes(tracker, 60_000, 0, SEED)).toEqual([]);
  });

  test("names the strike flashing right now", () => {
    const strike = firstStrikeFrom(10);
    expect(getFlashingLightningStrike(strike.at_ms + 10, RATE, SEED)?.slot).toBe(strike.slot);
    expect(getFlashingLightningStrike(strike.at_ms - 1, RATE, SEED)?.slot).not.toBe(strike.slot);
    expect(getFlashingLightningStrike(strike.at_ms + LIGHTNING_FLASH_MS + 1, RATE, SEED)?.slot ?? -1).not.toBe(strike.slot);
    expect(getFlashingLightningStrike(strike.at_ms + 10, 0, SEED)).toBeNull();
  });
});

describe("lightning bolt shape", () => {
  test("is the same for the same seed and differs between seeds", () => {
    expect(buildLightningBoltShape(42, 60)).toEqual(buildLightningBoltShape(42, 60));
    expect(buildLightningBoltShape(42, 60)).not.toEqual(buildLightningBoltShape(43, 60));
  });

  test("runs as one connected channel from the top down to the ground, with forks off it", () => {
    for (let seed = 1; seed < 40; seed++) {
      const segments = buildLightningBoltShape(seed * 7919, 70);
      expect(segments.length).toBeLessThanOrEqual(MAX_LIGHTNING_BOLT_SEGMENTS);
      const trunk = segments.filter((s) => s.weight === 1);
      expect(trunk[0]!.x0).toBe(0);
      expect(trunk[0]!.y0).toBe(70);
      expect(trunk.at(-1)!.y1).toBe(0);
      for (let i = 1; i < trunk.length; i++) {
        expect(trunk[i]!.x0).toBe(trunk[i - 1]!.x1);
        expect(trunk[i]!.y0).toBe(trunk[i - 1]!.y1);
      }
      const forks = segments.filter((s) => s.weight < 1);
      expect(forks.length).toBeGreaterThan(0);
      for (const fork of forks) {
        expect(fork.width).toBeLessThan(1);
        expect(fork.y1).toBeGreaterThanOrEqual(-1);
      }
    }
  });

  test("is jagged: the channel strays sideways from a straight line", () => {
    const trunk = buildLightningBoltShape(99, 70).filter((s) => s.weight === 1);
    const xs = trunk.map((s) => s.x1);
    expect(Math.max(...xs) - Math.min(...xs)).toBeGreaterThan(3);
  });
});

describe("lightning bolt geometry", () => {
  test("writes a quad per segment and draws only those", () => {
    const geometry = createLightningBoltGeometry();
    const segments = buildLightningBoltShape(5, 60);
    const written = writeLightningBoltGeometry(geometry, segments, 2, 60);
    expect(written).toBe(segments.length);
    expect(geometry.drawRange.count).toBe(segments.length * 6);
    const across = geometry.getAttribute("aAcross") as BufferAttribute;
    expect(across.getX(0)).toBe(1);
    expect(across.getX(1)).toBe(-1);
    // The top of the bolt is at full brightness; its foot fades into the horizon
    const weight = geometry.getAttribute("aWeight") as BufferAttribute;
    expect(weight.getX(0)).toBeCloseTo(1);
    const lastTrunk = segments.filter((s) => s.weight === 1).length - 1;
    expect(weight.getX(lastTrunk * 4 + 3)).toBeCloseTo(0);
  });

  test("never writes past its capacity", () => {
    const geometry = createLightningBoltGeometry(4);
    expect(writeLightningBoltGeometry(geometry, buildLightningBoltShape(5, 60), 2, 60)).toBe(4);
    expect(geometry.drawRange.count).toBe(24);
  });
});

describe("lightning bolt look", () => {
  const strike: ILightningStrike = {
    slot: 1,
    at_ms: 1000,
    heading: 0,
    distance: 100,
    brightness: 0.8,
    shape_seed: 1,
  };

  test("flickers like the flash, keeps a faint afterglow between strokes and ends with it", () => {
    expect(getLightningBoltIntensity(strike, 0)).toBeCloseTo(0.8);
    expect(getLightningBoltIntensity(strike, 100)).toBeGreaterThan(0.1);
    expect(getLightningBoltIntensity(strike, 140)).toBeGreaterThan(getLightningBoltIntensity(strike, 110));
    expect(getLightningBoltIntensity(strike, LIGHTNING_FLASH_MS)).toBe(0);
    expect(getLightningBoltIntensity(strike, -5)).toBe(0);
  });

  test("is drawn thicker far off and stands its foot below the ground", () => {
    expect(getLightningBoltWidth(200)).toBeGreaterThan(getLightningBoltWidth(25));
    expect(getLightningFootHeight(5, 7)).toBe(5 - LIGHTNING_FOOT_DEPTH);
    expect(getLightningFootHeight(Number.NaN, 7)).toBe(5 - LIGHTNING_FOOT_DEPTH);
  });
});
