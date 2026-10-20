import { describe, expect, test } from "bun:test";
import {
  ICE_SPIKE_GROW_SPAN,
  flameTongueHeight,
  iceSpikeGrowth,
  rockHopHeight,
  sampleFallingFlake,
} from "./spell-visual-motion";

describe("spell visual motion", () => {
  test("a flame waits for its turn, shoots up, roars and dies down", () => {
    expect(flameTongueHeight(0.1, 0.2)).toBe(0);
    expect(flameTongueHeight(0.25, 0.2)).toBeGreaterThan(0);
    expect(flameTongueHeight(0.5, 0.2)).toBe(1);
    expect(flameTongueHeight(0.95, 0.2)).toBeLessThan(0.5);
    expect(flameTongueHeight(1, 0.2)).toBe(0);
  });

  test("a rock hops only as the wave passes under it", () => {
    expect(rockHopHeight(0.3, 0.5)).toBe(0);
    expect(rockHopHeight(0.5 + 0.175, 0.5)).toBeCloseTo(1);
    expect(rockHopHeight(0.5 + 0.35, 0.5)).toBe(0);
    expect(rockHopHeight(0.55, 0.5)).toBeGreaterThan(0);
  });

  test("a spike bursts up as the ring passes it and sinks at the end", () => {
    expect(iceSpikeGrowth(0.4, 0.6, 0.3)).toBe(0);
    expect(iceSpikeGrowth(0.6, 0.6, 0.3)).toBe(0);
    expect(iceSpikeGrowth(0.6 + ICE_SPIKE_GROW_SPAN / 2, 0.6, 0.3)).toBeCloseTo(0.5);
    expect(iceSpikeGrowth(0.6 + ICE_SPIKE_GROW_SPAN, 0.6, 0.3)).toBe(1);
    expect(iceSpikeGrowth(1, 0.6, 0.5)).toBe(1);
    expect(iceSpikeGrowth(1, 0.6, 0.85)).toBeCloseTo(0.5);
    expect(iceSpikeGrowth(1, 0.6, 1)).toBe(0);
  });

  test("a flake falls from the cloud to the ground and drifts round its column", () => {
    for (let t = 0; t < 3; t += 0.1) {
      const flake = sampleFallingFlake(2, -1, 0.4, t, 7);
      expect(flake.y).toBeGreaterThanOrEqual(0);
      expect(flake.y).toBeLessThanOrEqual(7);
      expect(Math.hypot(flake.x - 2, flake.z + 1)).toBeCloseTo(0.35);
      expect(flake.fall).toBeGreaterThanOrEqual(0);
      expect(flake.fall).toBeLessThan(1);
    }
    // Different flakes are out of step
    expect(sampleFallingFlake(0, 0, 0.1, 1, 7).y).not.toBeCloseTo(sampleFallingFlake(0, 0, 0.7, 1, 7).y);
  });
});
