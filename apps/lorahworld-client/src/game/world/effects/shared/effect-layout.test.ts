import { describe, expect, test } from "bun:test";
import { Object3D, Vector3 } from "three";
import { placeSegment, ringPoints, scatterInDisc } from "./effect-layout";
import { createSeededRandom } from "./effect-seed";

describe("effect layout", () => {
  test("ring points sit evenly on the circle", () => {
    const points = ringPoints(4, 2);
    expect(points).toHaveLength(4);
    expect(points[0]![0]).toBeCloseTo(2);
    expect(points[0]![1]).toBeCloseTo(0);
    expect(points[1]![0]).toBeCloseTo(0);
    expect(points[1]![1]).toBeCloseTo(2);
    for (const [x, z] of points) {
      expect(Math.hypot(x, z)).toBeCloseTo(2);
    }
    expect(ringPoints(0, 2)).toEqual([]);
  });

  test("scattered points stay inside the disc, outside its hole", () => {
    const points = scatterInDisc(createSeededRandom(7), 200, 3, 1);
    expect(points).toHaveLength(200);
    for (const [x, z] of points) {
      const distance = Math.hypot(x, z);
      expect(distance).toBeGreaterThanOrEqual(1 - 1e-9);
      expect(distance).toBeLessThanOrEqual(3 + 1e-9);
    }
    // The same dice deal the same field
    expect(scatterInDisc(createSeededRandom(7), 5, 3)).toEqual(
      scatterInDisc(createSeededRandom(7), 5, 3),
    );
  });

  test("a segment is laid centred between its ends, along them, as long as they are apart", () => {
    const piece = new Object3D();
    placeSegment(piece, [0, 0, 0], [0, 0, 4], 0.1);
    expect(piece.position.toArray()).toEqual([0, 0, 2]);
    expect(piece.scale.y).toBeCloseTo(4);
    expect(piece.scale.x).toBeCloseTo(0.1);
    const along = new Vector3(0, 1, 0).applyQuaternion(piece.quaternion);
    expect(along.z).toBeCloseTo(1);
    // Two ends at one point leave a sliver, never a zero scale
    placeSegment(piece, [1, 1, 1], [1, 1, 1], 0.1);
    expect(piece.scale.y).toBeGreaterThan(0);
  });
});
