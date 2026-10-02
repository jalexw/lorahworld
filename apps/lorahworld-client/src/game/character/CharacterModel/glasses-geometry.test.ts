import { describe, expect, test } from "bun:test";
import { Box3 } from "three";
import { resolveFaceFeatures, type EyeType } from "@lorahworld/common/player";
import {
  createGlassesFrameGeometry,
  createGlassesLensGeometry,
  getGlassesLayout,
  LENS_BRIDGE_GAP,
  type GlassesLayout,
} from "./glasses-geometry";
import { EYE_STYLE_REGISTRY } from "./eye-style-registry";
import { createFaceLayout, type FaceLayout } from "./face/face-layout";

function faceFor(eyeType: EyeType, eyeSize: number, eyeSpacing: number = 1): FaceLayout {
  return createFaceLayout({
    features: resolveFaceFeatures({ eyeSpacing }),
    eyeType,
    eyeSize,
  });
}

/** The glasses for a face, as `Glasses` lays them out. */
function glassesFor(eyeType: EyeType, eyeSize: number, eyeSpacing: number = 1): GlassesLayout {
  const face = faceFor(eyeType, eyeSize, eyeSpacing);
  return getGlassesLayout({
    eyeSize,
    eyeExtent: EYE_STYLE_REGISTRY[eyeType].extent,
    socketX: face.eyeSocketX,
    socketY: face.eyeSocketY,
    eyeFrontZ: face.eyeFrontZ,
  });
}

function frameBounds(layout: GlassesLayout): Box3 {
  const geometry = createGlassesFrameGeometry(layout);
  geometry.computeBoundingBox();
  return geometry.boundingBox!;
}

describe("glasses layout", () => {
  test("the lenses float just in front of the eyes at any eye size", () => {
    for (const eyeSize of [0.5, 1, 1.5, 2]) {
      const face = faceFor("round", eyeSize);
      const { lensZ } = glassesFor("round", eyeSize);
      expect(lensZ).toBeGreaterThan(face.eyeFrontZ);
      expect(lensZ - face.eyeFrontZ).toBeLessThan(0.1);
    }
  });

  test("a lens ring clears a size-1 eye of any style", () => {
    for (const style of Object.values(EYE_STYLE_REGISTRY)) {
      const { lensRadius } = glassesFor(style.id, 1);
      expect(lensRadius).toBeGreaterThan(style.extent);
    }
  });

  test("lens rings never cross the centre line, however big the eyes get", () => {
    for (const eyeSpacing of [0.85, 1, 1.15]) {
      const { lensRadius, socketX } = glassesFor("star", 2, eyeSpacing);
      expect(lensRadius).toBeLessThanOrEqual(socketX - LENS_BRIDGE_GAP + 1e-9);
    }
  });

  test("the lenses follow the eyes when they are set wider apart", () => {
    const close = glassesFor("round", 1, 0.85);
    const wide = glassesFor("round", 1, 1.15);
    expect(wide.socketX).toBeGreaterThan(close.socketX);
  });
});

describe("glasses geometry", () => {
  test("the frames span both eyes and reach back along the head to the temples", () => {
    const layout = glassesFor("round", 1);
    const bounds: Box3 = frameBounds(layout);
    // Rings around both sockets...
    expect(bounds.min.x).toBeLessThan(-layout.socketX);
    expect(bounds.max.x).toBeGreaterThan(layout.socketX);
    // ...temples reaching past the sides of the head (radius 0.7)...
    expect(bounds.max.x).toBeGreaterThan(0.7);
    expect(bounds.min.z).toBeLessThan(0);
    // ...and nothing behind the lens plane at the front.
    expect(bounds.max.z).toBeCloseTo(layout.lensZ + 0.022, 2);
  });

  test("the lenses fill the rings", () => {
    const layout = glassesFor("round", 1);
    const lenses = createGlassesLensGeometry(layout);
    lenses.computeBoundingBox();
    const bounds: Box3 = lenses.boundingBox!;
    expect(bounds.max.x).toBeCloseTo(layout.socketX + layout.lensRadius, 5);
    expect(bounds.min.x).toBeCloseTo(-layout.socketX - layout.lensRadius, 5);
    expect(bounds.min.z).toBeCloseTo(layout.lensZ, 5);
    expect(bounds.max.z).toBeCloseTo(layout.lensZ, 5);
  });

  test("every build returns a fresh geometry the wearer may dispose", () => {
    const layout = glassesFor("round", 1);
    expect(createGlassesFrameGeometry(layout)).not.toBe(
      createGlassesFrameGeometry(layout),
    );
  });
});
