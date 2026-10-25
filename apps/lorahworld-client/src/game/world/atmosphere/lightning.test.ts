import { describe, expect, test } from "bun:test";
import {
  LIGHTNING_FLASH_MS,
  LIGHTNING_MAX_DISTANCE,
  LIGHTNING_MIN_DISTANCE,
  LIGHTNING_SLOT_MS,
  getLightningFlash,
  getLightningFlashProfile,
  getLightningStrikeInSlot,
  getLightningStrikesBetween,
  getThunderDelayMs,
} from "./lightning";

describe("the lightning schedule", () => {
  test("is the same for every client in a world, and differs between worlds", () => {
    const a = getLightningStrikesBetween(0, 600_000, 5, 7);
    const b = getLightningStrikesBetween(0, 600_000, 5, 7);
    expect(a).toEqual(b);
    const other = getLightningStrikesBetween(0, 600_000, 5, 8);
    expect(other).not.toEqual(a);
  });

  test("strikes about as often as the rate asks", () => {
    // Walk ten minutes a slot at a time, as a renderer would frame by frame
    let count = 0;
    for (let t = 0; t < 600_000; t += LIGHTNING_SLOT_MS) {
      count += getLightningStrikesBetween(t, t + LIGHTNING_SLOT_MS, 5, 3).length;
    }
    expect(count).toBeGreaterThan(30);
    expect(count).toBeLessThan(75);
  });

  test("never strikes without a rate", () => {
    expect(getLightningStrikeInSlot(12, 0)).toBeNull();
    expect(getLightningStrikesBetween(0, 60_000, 0)).toEqual([]);
    expect(getLightningFlash(1234, 0)).toBe(0);
  });

  test("each strike lands in its slot, in range, and its thunder follows", () => {
    for (let slot = 0; slot < 500; slot++) {
      const strike = getLightningStrikeInSlot(slot, 30, 11);
      if (!strike) {
        continue;
      }
      expect(strike.at_ms).toBeGreaterThanOrEqual(slot * LIGHTNING_SLOT_MS);
      expect(strike.at_ms).toBeLessThan((slot + 1) * LIGHTNING_SLOT_MS);
      expect(strike.distance).toBeGreaterThanOrEqual(LIGHTNING_MIN_DISTANCE);
      expect(strike.distance).toBeLessThanOrEqual(LIGHTNING_MAX_DISTANCE);
      expect(strike.brightness).toBeGreaterThan(0);
      expect(strike.brightness).toBeLessThanOrEqual(1);
      expect(getThunderDelayMs(strike)).toBeGreaterThan(0);
    }
  });

  test("a strike reported between two frames is reported once", () => {
    const seen = new Set<number>();
    for (let t = 0; t < 120_000; t += 16) {
      for (const strike of getLightningStrikesBetween(t, t + 16, 20, 5)) {
        expect(seen.has(strike.slot)).toBeFalse();
        seen.add(strike.slot);
      }
    }
    expect(seen.size).toBeGreaterThan(0);
  });
});

describe("the flash", () => {
  test("is brightest as it strikes and gone after it", () => {
    expect(getLightningFlashProfile(0)).toBeCloseTo(1);
    expect(getLightningFlashProfile(-1)).toBe(0);
    expect(getLightningFlashProfile(LIGHTNING_FLASH_MS)).toBe(0);
    expect(getLightningFlashProfile(80)).toBeLessThan(getLightningFlashProfile(0));
  });

  test("flashes at the moment a strike falls", () => {
    for (let slot = 0; slot < 200; slot++) {
      const strike = getLightningStrikeInSlot(slot, 30, 2);
      if (strike) {
        expect(getLightningFlash(strike.at_ms + 1, 30, 2)).toBeGreaterThan(0.3);
        return;
      }
    }
    throw new Error("no strike in 200 slots at 30 a minute");
  });
});
