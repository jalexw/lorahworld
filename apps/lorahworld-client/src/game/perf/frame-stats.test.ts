import { describe, expect, it } from "bun:test";
import {
  LONG_FRAME_MIN_MS,
  longFrameThresholdMs,
  percentileOfSorted,
  summarizeFrameIntervals,
} from "./frame-stats";

describe("percentileOfSorted", () => {
  it("picks the nearest-rank value, clamped to the list", () => {
    const sorted = [10, 20, 30, 40];
    expect(percentileOfSorted(sorted, 0.5)).toBe(20);
    expect(percentileOfSorted(sorted, 0.75)).toBe(30);
    expect(percentileOfSorted(sorted, 1)).toBe(40);
    expect(percentileOfSorted(sorted, 0)).toBe(10);
    expect(percentileOfSorted([], 0.5)).toBe(0);
  });
});

describe("summarizeFrameIntervals", () => {
  it("summarizes a steady 60 fps with one hitch", () => {
    const intervals = [...Array.from({ length: 99 }, () => 1000 / 60), 100];
    const summary = summarizeFrameIntervals(intervals);
    expect(summary.count).toBe(100);
    expect(summary.p50_ms).toBeCloseTo(16.67, 1);
    expect(summary.p99_ms).toBeCloseTo(16.67, 1);
    expect(summary.max_ms).toBeCloseTo(100, 3);
    expect(summary.fps).toBeCloseTo(100_000 / (99 * (1000 / 60) + 100), 3);
  });

  it("is empty for no frames", () => {
    expect(summarizeFrameIntervals([]).count).toBe(0);
  });
});

describe("longFrameThresholdMs", () => {
  it("scales with the median frame and never drops below the floor", () => {
    expect(longFrameThresholdMs(1000 / 30)).toBeCloseTo((1000 / 30) * 1.7, 3);
    expect(longFrameThresholdMs(1000 / 144)).toBe(LONG_FRAME_MIN_MS);
    // One missed vsync at 60 Hz (33 ms) is a long frame.
    expect(1000 / 30).toBeGreaterThan(longFrameThresholdMs(1000 / 60));
  });
});
