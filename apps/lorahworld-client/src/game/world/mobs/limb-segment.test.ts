import { describe, expect, test } from "bun:test";
import { Euler, Vector3 } from "three";
import { limbSegmentBetween, sideViewSegmentBetween } from "./limb-segment";

/** Where a cylinder's ends land once placed by a segment's transform. */
function endsOf(
  position: readonly [number, number, number],
  rotation: Euler,
  length: number,
): [Vector3, Vector3] {
  const centre = new Vector3(...position);
  const half = new Vector3(0, length / 2, 0).applyEuler(rotation);
  return [centre.clone().sub(half), centre.clone().add(half)];
}

describe("limb segments", () => {
  test("a segment in the x-y plane spans its two joints", () => {
    const segment = limbSegmentBetween([0.1, 0.2], [0.6, -0.3]);
    const [from, to] = endsOf(segment.position, new Euler(0, 0, segment.rotationZ), segment.length);
    expect(from.x).toBeCloseTo(0.1);
    expect(from.y).toBeCloseTo(0.2);
    expect(to.x).toBeCloseTo(0.6);
    expect(to.y).toBeCloseTo(-0.3);
  });

  test("a side-view segment spans its two joints in the y-z plane", () => {
    for (const [a, b] of [
      [[0, 0], [0.5, 0]],
      [[0, 0], [0, 0.5]],
      [[0.2, 0.1], [-0.1, 0.6]],
      [[0.4, 0.3], [0.1, -0.2]],
    ] as const) {
      const segment = sideViewSegmentBetween(a, b);
      const [from, to] = endsOf(segment.position, new Euler(segment.rotationX, 0, 0), segment.length);
      expect(from.x).toBeCloseTo(0);
      expect(from.y).toBeCloseTo(a[0]);
      expect(from.z).toBeCloseTo(a[1]);
      expect(to.y).toBeCloseTo(b[0]);
      expect(to.z).toBeCloseTo(b[1]);
    }
    // Upright is unrotated; straight ahead is a quarter turn
    expect(sideViewSegmentBetween([0, 0], [1, 0]).rotationX).toBeCloseTo(0);
    expect(sideViewSegmentBetween([0, 0], [0, 1]).rotationX).toBeCloseTo(Math.PI / 2);
  });
});
