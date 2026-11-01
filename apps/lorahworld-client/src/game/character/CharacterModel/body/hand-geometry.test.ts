import { describe, expect, test } from "bun:test";
import { Box3, type BufferGeometry, Vector3 } from "three";
import { createHandGeometry, getHandGeometry } from "./hand-geometry";

function bounds(geometry: BufferGeometry): Box3 {
  geometry.computeBoundingBox();
  return geometry.boundingBox!.clone();
}

describe("hand geometry", () => {
  const radius: number = 0.145;

  test("is a mitten about the size of the old ball hand, centred on the wrist", () => {
    const box: Box3 = bounds(createHandGeometry(radius, 1));
    const size: Vector3 = box.getSize(new Vector3());
    expect(size.y).toBeGreaterThan(radius * 1.9);
    expect(size.y).toBeLessThan(radius * 2.4);
    // Flatter from the palm to the back than it is from front to back
    expect(size.x).toBeLessThan(size.z);
    expect(box.containsPoint(new Vector3(0, 0, 0))).toBe(true);
  });

  test("puts the thumb on the front of the hand, turned in toward the body", () => {
    for (const side of [1, -1] as const) {
      const box: Box3 = bounds(createHandGeometry(radius, side));
      // The thumb reaches out in front of the palm...
      expect(box.max.z).toBeGreaterThan(radius * 1.1);
      // ...and toward the body: -x for the right hand, +x for the left
      const positions = createHandGeometry(radius, side).getAttribute("position");
      let sumX: number = 0;
      let count: number = 0;
      for (let index = 0; index < positions.count; index++) {
        if (positions.getZ(index) > radius) {
          sumX += positions.getX(index);
          count++;
        }
      }
      expect(count).toBeGreaterThan(0);
      expect((sumX / count) * side).toBeLessThan(0);
    }
  });

  test("is smooth-shaded and shared per size and side", () => {
    const geometry: BufferGeometry = getHandGeometry(radius, 1);
    expect(geometry.index).not.toBeNull();
    expect(geometry.getAttribute("normal").count).toBe(geometry.getAttribute("position").count);
    expect(getHandGeometry(radius, 1)).toBe(geometry);
    expect(getHandGeometry(radius, -1)).not.toBe(geometry);
  });
});
