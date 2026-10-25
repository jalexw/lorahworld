import { describe, expect, test } from "bun:test";
import { getWindHeading } from "../../wind";
import { CLOUD_DRIFT_SPEED, getCloudDrift, getPrevailingWindHeading } from "./cloud-drift";
import {
  CLOUD_FIELD_SPAN,
  cloudCoverThreshold,
  wrapToCloudField,
} from "./cloud-layer";

function angleBetween(a: number, b: number): number {
  const d = Math.atan2(Math.sin(a - b), Math.cos(a - b));
  return Math.abs(d);
}

describe("cloud drift", () => {
  test("is a pure function of the world's clock and seed", () => {
    expect(getCloudDrift(123_456, 42)).toEqual(getCloudDrift(123_456, 42));
    expect(getCloudDrift(123_456, 42)).not.toEqual(getCloudDrift(123_456, 43));
  });

  test("moves smoothly: a frame's step is about the drift speed times the frame", () => {
    for (const t of [0, 10_000, 3_600_000, 9_000_000_000]) {
      const a = getCloudDrift(t, 7);
      const b = getCloudDrift(t + 16, 7);
      const step = Math.hypot(b.x - a.x, b.z - a.z);
      expect(step).toBeGreaterThan(CLOUD_DRIFT_SPEED * 0.016 * 0.9);
      expect(step).toBeLessThan(CLOUD_DRIFT_SPEED * 0.016 * 1.9);
    }
  });

  test("heads roughly where the wind blows", () => {
    const seed = 0x1234567;
    for (let t = 0; t < 2_000_000; t += 7_777) {
      const a = getCloudDrift(t, seed);
      const b = getCloudDrift(t + 100, seed);
      const heading = Math.atan2(b.z - a.z, b.x - a.x);
      expect(angleBetween(heading, getWindHeading(t + 50, seed))).toBeLessThan(0.5);
    }
  });

  test("keeps the wind's base heading", () => {
    // Over a long span the wander averages out along the prevailing heading
    const seed = 99;
    const a = getCloudDrift(0, seed);
    const b = getCloudDrift(10_000_000, seed);
    const heading = Math.atan2(b.z - a.z, b.x - a.x);
    expect(angleBetween(heading, getPrevailingWindHeading(seed))).toBeLessThan(0.05);
  });

  test("writes into the object it is given", () => {
    const out = { x: 0, z: 0 };
    expect(getCloudDrift(5_000, 1, out)).toBe(out);
  });
});

describe("cloud layer", () => {
  test("wraps positions into one tile of the field", () => {
    expect(wrapToCloudField(0)).toBe(0);
    expect(wrapToCloudField(CLOUD_FIELD_SPAN + 3)).toBeCloseTo(3);
    expect(wrapToCloudField(-1)).toBeCloseTo(CLOUD_FIELD_SPAN - 1);
    expect(wrapToCloudField(1e9 * CLOUD_FIELD_SPAN + 5)).toBeLessThan(CLOUD_FIELD_SPAN);
  });

  test("clouds every rank byte at full cover and none at zero", () => {
    expect(cloudCoverThreshold(0)).toBe(0);
    expect(255 / 255).toBeLessThan(cloudCoverThreshold(1));
    expect(cloudCoverThreshold(2)).toBe(cloudCoverThreshold(1));
    expect(cloudCoverThreshold(Number.NaN)).toBe(0);
    // A byte b is clouded at cover c exactly when b < c * 256
    expect(51 / 255).toBeLessThan(cloudCoverThreshold(0.2));
    expect(52 / 255).toBeGreaterThanOrEqual(cloudCoverThreshold(0.2) - 1e-9);
  });
});
