import { describe, expect, test } from "bun:test";
import { limbSegmentBetween } from "./limb-segment";
import { SPIDER_FOOT, SPIDER_LEGS, spiderLegPose } from "./spider-legs";

/** Where a leg's foot lands on the ground, seen from above. */
function footDirection(yaw: number): [number, number] {
  // three.js: rotating +x about y by yaw gives (cos yaw, 0, -sin yaw)
  return [Math.cos(yaw), -Math.sin(yaw)];
}

describe("the spider's legs", () => {
  test("four a side, each reaching out to its own side, the front pair forward and the back pair back", () => {
    expect(SPIDER_LEGS).toHaveLength(8);
    for (const side of [-1, 1] as const) {
      const legs = SPIDER_LEGS.filter((leg) => leg.side === side);
      expect(legs).toHaveLength(4);
      const reaches = legs.map((leg) => footDirection(leg.yaw));
      for (const [x] of reaches) {
        expect(Math.sign(x)).toBe(side);
      }
      // Front to back: each pair reaches less far forward than the last
      for (let i = 1; i < reaches.length; i++) {
        expect(reaches[i]![1]).toBeLessThan(reaches[i - 1]![1]);
      }
      expect(reaches[0]![1]).toBeGreaterThan(0);
      expect(reaches[3]![1]).toBeLessThan(0);
    }
  });

  test("walk in two alternating tetrapods, each half lifted while the other half stands", () => {
    const lifted = (phase: number) =>
      SPIDER_LEGS.map((leg) => spiderLegPose(leg, phase, 1).lift > 0);
    const first = lifted(Math.PI / 2);
    const second = lifted((3 * Math.PI) / 2);
    expect(first.filter(Boolean)).toHaveLength(4);
    expect(second).toEqual(first.map((up) => !up));
    // Neighbours on a side never lift together
    for (const side of [-1, 1] as const) {
      const sideLifted = SPIDER_LEGS.map((leg, i) => ({ leg, up: first[i]! }))
        .filter(({ leg }) => leg.side === side)
        .map(({ up }) => up);
      expect(sideLifted).toEqual([sideLifted[0]!, !sideLifted[0]!, sideLifted[0]!, !sideLifted[0]!]);
    }
  });

  test("stand still with every foot planted", () => {
    for (const leg of SPIDER_LEGS) {
      const pose = spiderLegPose(leg, 1.3, 0);
      expect(Math.abs(pose.swing)).toBe(0);
      expect(pose.lift).toBe(0);
    }
  });

  test("a lifted leg swings forward, toward the head, on both sides", () => {
    for (const leg of SPIDER_LEGS) {
      // A quarter cycle before its highest point the leg is swinging forward
      const pose = spiderLegPose(leg, -leg.phaseOffset, 1);
      const before = footDirection(leg.yaw)[1];
      const after = footDirection(leg.yaw + pose.swing)[1];
      expect(after).toBeGreaterThan(before);
    }
  });

  test("the feet reach the ground below the hips", () => {
    expect(SPIDER_FOOT[1]).toBeLessThan(0);
  });
});

describe("limb segments", () => {
  test("span their two joints", () => {
    const segment = limbSegmentBetween([0, 0], [3, 4]);
    expect(segment.length).toBe(5);
    expect(segment.position).toEqual([1.5, 2, 0]);
    // The cylinder's +y, turned by rotationZ, points from the first joint to the second
    expect(-Math.sin(segment.rotationZ)).toBeCloseTo(3 / 5);
    expect(Math.cos(segment.rotationZ)).toBeCloseTo(4 / 5);
  });
});
