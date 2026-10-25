import { describe, expect, test } from "bun:test";
import {
  CLOCK_JUMP_MS,
  MAX_CLOCK_EXTRAPOLATION_MS,
  createWorldClockTracker,
  smoothWorldClock,
} from "./world-clock-smoothing";

describe("smoothing the world clock between syncs", () => {
  test("carries the latest sync forward by the frame time since it arrived", () => {
    const tracker = createWorldClockTracker();
    expect(smoothWorldClock(tracker, 10_000, 1)).toBe(10_000);
    expect(smoothWorldClock(tracker, 10_000, 1.016)).toBeCloseTo(10_016);
  });

  test("never carries it past the cap", () => {
    const tracker = createWorldClockTracker();
    smoothWorldClock(tracker, 10_000, 1);
    expect(smoothWorldClock(tracker, 10_000, 5)).toBe(10_000 + MAX_CLOCK_EXTRAPOLATION_MS);
  });

  test("does not step back when a sync lands behind the extrapolation", () => {
    const tracker = createWorldClockTracker();
    smoothWorldClock(tracker, 10_000, 1);
    const ahead = smoothWorldClock(tracker, 10_000, 1.04);
    expect(smoothWorldClock(tracker, 10_025, 1.041)).toBeGreaterThanOrEqual(ahead);
  });

  test("follows a jump either way", () => {
    const tracker = createWorldClockTracker();
    smoothWorldClock(tracker, 100_000, 1);
    expect(smoothWorldClock(tracker, 100_000 - CLOCK_JUMP_MS * 3, 1.1)).toBe(100_000 - CLOCK_JUMP_MS * 3);
    expect(smoothWorldClock(tracker, 900_000, 1.2)).toBe(900_000);
  });
});
