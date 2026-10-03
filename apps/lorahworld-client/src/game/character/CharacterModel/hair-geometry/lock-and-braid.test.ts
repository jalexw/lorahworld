import { describe, expect, test } from "bun:test";
import { Vector3 } from "three";
import { createHairBraidGeometry, createHairLobeGeometry, layoutBraidPlaits } from "./braid";
import { createHairLockGeometry } from "./lock";
import { createShapedHairTailGeometry, sampleHairCurve } from "./tail";

/** A braid hanging straight down behind the head. */
const HANGING = {
  points: [new Vector3(0, -0.3, -0.8), new Vector3(0, -0.6, -0.8), new Vector3(0, -0.9, -0.8)],
  plaits: 8,
  width: (t: number): number => 0.2 - 0.06 * t,
};

describe("braids", () => {
  test("plaits alternate sides of the braid's line, each slanting in toward the middle", () => {
    const plaits = layoutBraidPlaits(HANGING);
    expect(plaits).toHaveLength(8);
    plaits.forEach((plait, index) => {
      expect(plait.side).toBe(index % 2 === 0 ? 1 : -1);
      // Hanging down the back of the head the braid faces backward...
      expect(plait.facing.z).toBeLessThan(-0.9);
      // ...its plaits sit to either side of its line (x = 0)...
      const across = Math.sign(plait.center.x);
      expect(across).not.toBe(0);
      // ...and each one's lower end (along runs down the braid) crosses in
      // toward the middle
      expect(plait.along.y).toBeLessThan(0);
      expect(Math.sign(plait.along.x)).toBe(-across);
    });
    expect(Math.sign(plaits[0]!.center.x)).toBe(-Math.sign(plaits[1]!.center.x));
  });

  test("plaits overlap their neighbours and follow the braid's width", () => {
    const plaits = layoutBraidPlaits(HANGING);
    for (let index = 1; index < plaits.length; index++) {
      const gap = plaits[index]!.center.distanceTo(plaits[index - 1]!.center);
      expect(gap).toBeLessThan(plaits[index]!.radii[1] * 2);
    }
    expect(plaits[0]!.radii[0]).toBeGreaterThan(plaits.at(-1)!.radii[0]);
  });

  test("a lobe is an ellipsoid with its long axis where it is told", () => {
    const lobe = createHairLobeGeometry(
      new Vector3(1, 2, 3),
      new Vector3(0, 1, 0),
      new Vector3(0, 0, 1),
      [0.1, 0.3, 0.2],
    );
    lobe.computeBoundingBox();
    const size = lobe.boundingBox!.getSize(new Vector3());
    expect(size.x).toBeCloseTo(0.2, 2);
    expect(size.y).toBeCloseTo(0.6, 2);
    expect(size.z).toBeCloseTo(0.4, 2);
    expect(lobe.boundingBox!.getCenter(new Vector3()).distanceTo(new Vector3(1, 2, 3))).toBeLessThan(0.01);
  });

  test("a braid is one geometry with normals, reaching from its root to its end", () => {
    const braid = createHairBraidGeometry(HANGING);
    expect(braid.getAttribute("normal").count).toBe(braid.getAttribute("position").count);
    braid.computeBoundingBox();
    expect(braid.boundingBox!.max.y).toBeGreaterThan(-0.35);
    expect(braid.boundingBox!.min.y).toBeLessThan(-0.85);
  });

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
