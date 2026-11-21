import { describe, expect, test } from "bun:test";
import { Box3 } from "three";
import { getBowGeometry, type IBowShape } from "./bow-geometry";

const SHAPE: IBowShape = { span: 0.8, loopHeight: 0.3, thickness: 0.12, tailLength: 0.4 };

describe("a ribbon bow", () => {
  test("spans its width, symmetric across its knot, its tails hanging below", () => {
    const { geometry, bottomY } = getBowGeometry(SHAPE);
    const box = new Box3().setFromBufferAttribute(geometry.getAttribute("position") as never);
    expect(box.max.x).toBeCloseTo(SHAPE.span / 2, 1);
    expect(box.min.x).toBeCloseTo(-SHAPE.span / 2, 1);
    expect(box.min.y).toBeLessThan(-SHAPE.tailLength * 0.8);
    expect(bottomY).toBeLessThan(0);
    expect(box.max.z - box.min.z).toBeLessThan(SHAPE.thickness * 1.3);
    expect(geometry.getAttribute("uv")).toBeDefined();
  });

  test("is built once per shape and shared", () => {
    expect(getBowGeometry({ ...SHAPE })).toBe(getBowGeometry(SHAPE));
    expect(getBowGeometry({ ...SHAPE, tailLength: 0 }).geometry).not.toBe(getBowGeometry(SHAPE).geometry);
  });
});
