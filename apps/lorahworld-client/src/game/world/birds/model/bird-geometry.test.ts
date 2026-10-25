import { describe, expect, it } from "bun:test";
import { Box3, Color, type BufferGeometry } from "three";
import { BIRD_KIND_IDS, getBirdKindDefinition } from "../bird-kinds";
import { createBirdModel } from "./bird-geometry";
import { mirroredX } from "./bird-geometry-parts";
import { createBirdMaterial, getBirdModel } from "./bird-models";

function boxOf(geometry: BufferGeometry): Box3 {
  return new Box3().setFromBufferAttribute(geometry.getAttribute("position") as never);
}

function hasColour(geometry: BufferGeometry, hex: string): boolean {
  const color = new Color(hex);
  const colors = geometry.getAttribute("color");
  for (let i = 0; i < colors.count; i++) {
    if (
      Math.abs(colors.getX(i) - color.r) < 1e-6 &&
      Math.abs(colors.getY(i) - color.g) < 1e-6 &&
      Math.abs(colors.getZ(i) - color.b) < 1e-6
    ) {
      return true;
    }
  }
  return false;
}

describe("bird models", () => {
  it("builds every kind at its own size: body along +z, wings spanning its wingspan", () => {
    for (const id of BIRD_KIND_IDS) {
      const { look } = getBirdKindDefinition(id);
      const model = createBirdModel(look);
      const body = boxOf(model.body);
      // The head and beak lead (+z), the tail trails
      expect(body.max.z).toBeGreaterThan(0);
      expect(body.max.z - body.min.z).toBeGreaterThanOrEqual(look.body_length * 0.9);
      const right = boxOf(model.wing_right);
      const left = boxOf(model.wing_left);
      expect(right.min.x).toBeGreaterThanOrEqual(-1e-6);
      expect(left.max.x).toBeLessThanOrEqual(1e-6);
      const span = model.hinge[0] * 2 + (right.max.x - right.min.x) * 2;
      expect(span).toBeCloseTo(look.wingspan, 1);
      // Wing tips darker (or just different) than the wing, where the kind says so
      expect(hasColour(model.wing_right, look.wing_tip)).toBe(true);
      expect(hasColour(model.body, look.belly)).toBe(true);
      for (const geometry of [model.body, model.wing_right, model.wing_left]) {
        expect(geometry.index).toBeNull();
        expect(geometry.getAttribute("uv")).toBeUndefined();
        expect(geometry.getAttribute("color").count).toBe(geometry.getAttribute("position").count);
      }
    }
  });

  it("mirrors a wing so it still faces outward", () => {
    const { wing_right } = createBirdModel(getBirdKindDefinition("gull").look);
    const left = mirroredX(wing_right);
    const a = wing_right.getAttribute("position");
    const b = left.getAttribute("position");
    // The first triangle's corners, mirrored and rewound
    expect(b.getX(0)).toBeCloseTo(-a.getX(0));
    expect(b.getX(1)).toBeCloseTo(-a.getX(2));
    expect(b.getX(2)).toBeCloseTo(-a.getX(1));
  });

  it("shares one model per kind, drawn with the bushes' flat vertex colours", () => {
    expect(getBirdModel("crow")).toBe(getBirdModel("crow"));
    const material = createBirdMaterial();
    expect(material.vertexColors).toBe(true);
    expect(material.flatShading).toBe(true);
    expect(material.map).toBeNull();
    expect(material.transparent).toBe(false);
    material.dispose();
  });
});
