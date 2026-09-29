import { describe, expect, it } from "bun:test";
import { Box3, Color, FrontSide } from "three";
import {
  BEE_BODY_COLOR,
  BEE_BODY_HALF_LENGTH,
  BEE_STRIPE_COLOR,
  BEE_WING_COLOR,
  createBeeMaterial,
  getBeeGeometry,
  isBeeStripe,
} from "./bee-appearance";

describe("bee appearance", () => {
  it("is a bee-sized body pointing along +z, with wings to either side", () => {
    const geometry = getBeeGeometry();
    expect(getBeeGeometry()).toBe(geometry);
    const box: Box3 = geometry.boundingBox!;
    expect(box.max.z - box.min.z).toBeCloseTo(BEE_BODY_HALF_LENGTH * 2, 3);
    expect(box.max.z - box.min.z).toBeGreaterThanOrEqual(0.06);
    expect(box.max.z - box.min.z).toBeLessThanOrEqual(0.1);
    // Symmetric about its long axis, and no wider than a bee's wingspan
    expect(box.max.x).toBeCloseTo(-box.min.x, 6);
    expect(box.max.x - box.min.x).toBeLessThan(0.14);
  });

  it("carries the body, stripe and wing colours in its vertex colours", () => {
    const colors = getBeeGeometry().getAttribute("color");
    const seen = new Set<string>();
    for (let i = 0; i < colors.count; i++) {
      seen.add(new Color(colors.getX(i), colors.getY(i), colors.getZ(i)).getHexString());
    }
    for (const color of [BEE_BODY_COLOR, BEE_STRIPE_COLOR, BEE_WING_COLOR]) {
      expect(seen.has(new Color(color).getHexString())).toBe(true);
    }
  });

  it("bands the body from the sting to the head", () => {
    expect(isBeeStripe(0)).toBe(true);
    expect(isBeeStripe(0.15)).toBe(false);
    expect(isBeeStripe(0.3)).toBe(true);
    expect(isBeeStripe(0.45)).toBe(false);
    expect(isBeeStripe(0.95)).toBe(true);
  });

  it("uses the vertex-coloured, flat-shaded, opaque program the bushes already warm up", () => {
    const material = createBeeMaterial();
    expect(material.vertexColors).toBe(true);
    expect(material.flatShading).toBe(true);
    expect(material.transparent).toBe(false);
    expect(material.side).toBe(FrontSide);
    expect(material.map).toBeNull();
    expect(material.emissiveMap).toBeNull();
    expect(material.emissiveIntensity).toBeGreaterThan(0);
    material.dispose();
  });
});
