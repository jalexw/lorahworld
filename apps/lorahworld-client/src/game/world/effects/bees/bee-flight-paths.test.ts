import { describe, expect, it } from "bun:test";
import {
  addBeeWobble,
  beeArcLift,
  beeFlightEase,
  BEE_ARC_MAX_LIFT,
  BEE_FLOWER_HOVER_HEIGHT,
  BEE_HOVER_BOB,
  BEE_HOVER_RADIUS,
  BEE_ORBIT_BREATHE,
  BEE_ORBIT_BOB,
  BEE_ORBIT_LIFT,
  BEE_ORBIT_MAX_RADIUS,
  BEE_WOBBLE_AMPLITUDE,
  writeBeeArcPoint,
  writeBeeFlowerHead,
  writeBeeHiveCentre,
  writeBeeHoverOffset,
  writeBeeOrbitOffset,
  type IBeePoint,
} from "./bee-flight-paths";

const point = (x = 0, y = 0, z = 0): IBeePoint => ({ x, y, z });

describe("bee flight paths", () => {
  it("anchors at the middle of the hive and over the flower's head", () => {
    expect(writeBeeHiveCentre([2, 5, -3], point())).toEqual(point(2.5, 5.5, -2.5));
    expect(writeBeeFlowerHead([2, 1, -3], point())).toEqual(
      point(2.5, 1 + BEE_FLOWER_HOVER_HEIGHT, -2.5),
    );
  });

  it("eases along a leg without ever stopping", () => {
    expect(beeFlightEase(0)).toBe(0);
    expect(beeFlightEase(1)).toBeCloseTo(1, 10);
    expect(beeFlightEase(-1)).toBe(0);
    expect(beeFlightEase(2)).toBeCloseTo(1, 10);
    let previous = 0;
    for (let u = 0.01; u <= 1; u += 0.01) {
      const s: number = beeFlightEase(u);
      // Still moving at a fair share of its mean pace, even at the ends
      expect(s - previous).toBeGreaterThan(0.003);
      previous = s;
    }
  });

  it("bows a leg up and to one side, from end to end", () => {
    const from = point(0, 5, 0);
    const to = point(4, 1, 0);
    expect(writeBeeArcPoint(from, to, 0.6, 0.3, 0, point())).toEqual(from);
    expect(writeBeeArcPoint(from, to, 0.6, 0.3, 1, point())).toEqual(to);
    const middle = writeBeeArcPoint(from, to, 0.6, 0.3, 0.5, point());
    expect(middle.x).toBeCloseTo(2, 10);
    expect(middle.y).toBeCloseTo(3 + 0.6, 10);
    // Sideways is square to the line: along z for a leg along x
    expect(Math.abs(middle.z)).toBeCloseTo(0.3, 10);
    for (let s = 0; s <= 1; s += 0.05) {
      const p = writeBeeArcPoint(from, to, 0.6, -0.3, s, point());
      expect(p.y).toBeGreaterThanOrEqual(5 + (1 - 5) * s - 1e-9);
    }
  });

  it("copes with a straight drop", () => {
    const p = writeBeeArcPoint(point(0, 4, 0), point(0, 1, 0), 0.4, 0.2, 0.5, point());
    expect(Number.isFinite(p.x) && Number.isFinite(p.z)).toBe(true);
    expect(p.y).toBeCloseTo(2.5 + 0.4, 10);
  });

  it("caps how high a long leg bows", () => {
    expect(beeArcLift(1)).toBeLessThan(beeArcLift(3));
    expect(beeArcLift(100)).toBe(BEE_ARC_MAX_LIFT);
  });

  it("hovers in small circles that begin and end at the flower's head", () => {
    const start = writeBeeHoverOffset(0, 3.7, 1, point());
    expect(Math.hypot(start.x, start.y, start.z)).toBe(0);
    const end = writeBeeHoverOffset(1, 5.1, 1, point());
    expect(Math.hypot(end.x, end.y, end.z)).toBeLessThan(1e-9);
    for (let u = 0; u <= 1; u += 0.02) {
      const p = writeBeeHoverOffset(u, u * 3, 2, point());
      expect(Math.hypot(p.x, p.z)).toBeLessThanOrEqual(BEE_HOVER_RADIUS + 1e-9);
      expect(Math.abs(p.y)).toBeLessThanOrEqual(BEE_HOVER_BOB + 1e-9);
    }
  });

  it("loops round the hive above its middle, leaving from and returning to it", () => {
    const start = writeBeeOrbitOffset(0, 0, 1, 1, 0.5, point());
    expect(Math.hypot(start.x, start.y, start.z)).toBe(0);
    const end = writeBeeOrbitOffset(1, 6, 1, -1, 0.5, point());
    expect(Math.hypot(end.x, end.y, end.z)).toBeLessThan(1e-9);
    const reach = BEE_ORBIT_MAX_RADIUS * (1 + BEE_ORBIT_BREATHE);
    for (let u = 0; u <= 1; u += 0.01) {
      const p = writeBeeOrbitOffset(u, u * 7, BEE_ORBIT_MAX_RADIUS, 1, 0.3, point());
      expect(Math.hypot(p.x, p.z)).toBeLessThanOrEqual(reach + 1e-9);
      expect(p.y).toBeGreaterThanOrEqual(0);
      expect(p.y).toBeLessThanOrEqual(BEE_ORBIT_LIFT + BEE_ORBIT_BOB + 1e-9);
    }
    const middle = writeBeeOrbitOffset(0.5, 3, BEE_ORBIT_MAX_RADIUS, 1, 0.3, point());
    expect(Math.hypot(middle.x, middle.z)).toBeGreaterThan(BEE_ORBIT_MAX_RADIUS * 0.8);
  });

  it("buzzes within its amplitude, and not at all at zero", () => {
    expect(addBeeWobble(1.3, 0.4, 0, point(1, 2, 3))).toEqual(point(1, 2, 3));
    for (let t = 0; t < 3; t += 0.013) {
      const p = addBeeWobble(t, 0.4, 1, point());
      for (const axis of [p.x, p.y, p.z]) {
        expect(Math.abs(axis)).toBeLessThanOrEqual(BEE_WOBBLE_AMPLITUDE + 1e-12);
      }
    }
  });
});
