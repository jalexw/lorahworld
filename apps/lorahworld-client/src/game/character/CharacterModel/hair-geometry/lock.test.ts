import { describe, expect, test } from "bun:test";
import { Vector3 } from "three";
import { createHairLockGeometry } from "./lock";
import { createShapedHairTailGeometry, sampleHairCurve } from "./tail";

/** A tail hanging straight down behind the head. */
const HANGING = {
  points: [new Vector3(0, -0.3, -0.8), new Vector3(0, -0.6, -0.8), new Vector3(0, -0.9, -0.8)],
};

describe("tails", () => {
  test("a shaped tail's beads take the radius it is given along it", () => {
    const tail = createShapedHairTailGeometry(HANGING.points, (t) => (t < 0.5 ? 0.2 : 0.05), 3);
    tail.computeBoundingBox();
    expect(tail.boundingBox!.max.x).toBeCloseTo(0.2, 2);
    expect(sampleHairCurve(HANGING.points)(1).y).toBeCloseTo(-0.9, 9);
  });
});

describe("locks", () => {
  test("a lock is one smooth closed tube, facing out all the way round, root to tip", () => {
    const points = [new Vector3(0.6, 0.3, 0.4), new Vector3(0.7, 0, 0.35), new Vector3(0.6, -0.4, 0.35)];
    const lock = createHairLockGeometry(points, (t) => 0.07 - 0.04 * t, 16, 8);
    const positions = lock.getAttribute("position");
    const normals = lock.getAttribute("normal");
    // 17 rings of 8 and the two end caps' centres
    expect(positions.count).toBe(17 * 8 + 2);
    const curve = sampleHairCurve(points);
    for (let index = 0; index < 17 * 8; index++) {
      const ring = Math.floor(index / 8);
      const center = curve(ring / 16);
      const vertex = new Vector3().fromBufferAttribute(positions, index);
      const out = vertex.clone().sub(center);
      // Each ring sits at the lock's radius there, and every normal faces out of it
      expect(out.length()).toBeCloseTo(0.07 - (0.04 * ring) / 16, 4);
      expect(out.dot(new Vector3().fromBufferAttribute(normals, index))).toBeGreaterThan(0);
    }
    lock.computeBoundingBox();
    expect(lock.boundingBox!.max.y).toBeGreaterThan(0.3);
    expect(lock.boundingBox!.min.y).toBeLessThan(-0.4);
  });
});
