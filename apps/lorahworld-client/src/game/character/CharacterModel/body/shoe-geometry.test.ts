import { describe, expect, test } from "bun:test";
import { Vector3 } from "three";
import { createShoeGeometry } from "./shoe-geometry";

describe("the bean shoe", () => {
  const shape = { length: 0.5, width: 0.34, height: 0.26 };

  test("stands on its sole and fills its footprint, toe forward", () => {
    const geometry = createShoeGeometry(shape);
    const box = geometry.boundingBox!;
    expect(box.min.y).toBeCloseTo(0, 5);
    expect(box.max.y).toBeCloseTo(shape.height, 2);
    expect(box.max.x - box.min.x).toBeCloseTo(shape.width, 2);
    expect(box.max.z - box.min.z).toBeCloseTo(shape.length, 2);
    // More of it is in front of its middle than behind
    expect(box.max.z).toBeGreaterThan(-box.min.z);
  });

  test("is round rather than boxy: its corners are cut away", () => {
    const geometry = createShoeGeometry(shape);
    const positions = geometry.getAttribute("position");
    const vertex = new Vector3();
    for (let index = 0; index < positions.count; index++) {
      vertex.fromBufferAttribute(positions, index);
      // No vertex reaches a top corner of the bounding box
      const cornerness: number =
        Math.abs(vertex.x) / (shape.width / 2) + vertex.y / shape.height;
      expect(cornerness).toBeLessThan(1.6);
    }
  });

  test("its sole is flat and its top lower at the toe than the heel", () => {
    const geometry = createShoeGeometry(shape);
    const positions = geometry.getAttribute("position");
    const vertex = new Vector3();
    let toeTop: number = 0;
    let heelTop: number = 0;
    let flatSole: number = 0;
    for (let index = 0; index < positions.count; index++) {
      vertex.fromBufferAttribute(positions, index);
      if (Math.abs(vertex.x) < 0.02 && vertex.z > 0.2) toeTop = Math.max(toeTop, vertex.y);
      if (Math.abs(vertex.x) < 0.02 && vertex.z < -0.13) heelTop = Math.max(heelTop, vertex.y);
      if (vertex.y < shape.height * 0.12) flatSole++;
    }
    expect(toeTop).toBeLessThan(heelTop);
    expect(flatSole).toBeGreaterThan(positions.count / 4);
  });
});
