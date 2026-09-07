import { describe, expect, test } from "bun:test";
import { Box3 } from "three";
import {
  createGlassesFrameGeometry,
  createGlassesLensGeometry,
  getGlassesLayout,
  MAX_LENS_RADIUS,
} from "./glasses-geometry";
import { EYE_STYLE_REGISTRY } from "./eye-style-registry";
import { EYE_FRONT_Z, EYE_SOCKET_X, EYE_SOCKET_Z } from "./eye-layout";

function frameBounds(eyeSize: number, eyeExtent: number): Box3 {
  const geometry = createGlassesFrameGeometry(
    getGlassesLayout({ eyeSize, eyeExtent }),
  );
  geometry.computeBoundingBox();
  return geometry.boundingBox!;
}

describe("glasses layout", () => {
  test("the lenses float just in front of the eyeballs at any eye size", () => {
    for (const eyeSize of [0.5, 1, 1.5, 2]) {
      const { lensZ } = getGlassesLayout({
        eyeSize,
        eyeExtent: EYE_STYLE_REGISTRY.round.extent,
      });
      const eyeFrontZ: number = EYE_SOCKET_Z + EYE_FRONT_Z * eyeSize;
      expect(lensZ).toBeGreaterThan(eyeFrontZ);
      expect(lensZ - eyeFrontZ).toBeLessThan(0.1);
    }
  });

  test("a lens ring clears a size-1 eye of any style", () => {
    for (const style of Object.values(EYE_STYLE_REGISTRY)) {
      const { lensRadius } = getGlassesLayout({
        eyeSize: 1,
        eyeExtent: style.extent,
      });
      expect(lensRadius).toBeGreaterThan(style.extent);
    }
  });

  test("lens rings never cross the centre line, however big the eyes get", () => {
    const { lensRadius } = getGlassesLayout({
      eyeSize: 2,
      eyeExtent: EYE_STYLE_REGISTRY.star.extent,
    });
    expect(lensRadius).toBe(MAX_LENS_RADIUS);
    expect(lensRadius).toBeLessThan(EYE_SOCKET_X);
  });
});

describe("glasses geometry", () => {
  test("the frames span both eyes and reach back along the head to the temples", () => {
    const bounds: Box3 = frameBounds(1, EYE_STYLE_REGISTRY.round.extent);
    // Rings around both sockets...
    expect(bounds.min.x).toBeLessThan(-EYE_SOCKET_X);
    expect(bounds.max.x).toBeGreaterThan(EYE_SOCKET_X);
    // ...temples reaching past the sides of the head (radius 0.7)...
    expect(bounds.max.x).toBeGreaterThan(0.7);
    expect(bounds.min.z).toBeLessThan(0);
    // ...and nothing behind the lens plane at the front.
    const { lensZ } = getGlassesLayout({ eyeSize: 1, eyeExtent: EYE_STYLE_REGISTRY.round.extent });
    expect(bounds.max.z).toBeCloseTo(lensZ + 0.022, 2);
  });

  test("the lenses fill the rings", () => {
    const layout = getGlassesLayout({ eyeSize: 1, eyeExtent: EYE_STYLE_REGISTRY.round.extent });
    const lenses = createGlassesLensGeometry(layout);
    lenses.computeBoundingBox();
    const bounds: Box3 = lenses.boundingBox!;
    expect(bounds.max.x).toBeCloseTo(EYE_SOCKET_X + layout.lensRadius, 5);
    expect(bounds.min.x).toBeCloseTo(-EYE_SOCKET_X - layout.lensRadius, 5);
    expect(bounds.min.z).toBeCloseTo(layout.lensZ, 5);
    expect(bounds.max.z).toBeCloseTo(layout.lensZ, 5);
  });

  test("every build returns a fresh geometry the wearer may dispose", () => {
    const layout = getGlassesLayout({ eyeSize: 1, eyeExtent: 0.15 });
    expect(createGlassesFrameGeometry(layout)).not.toBe(
      createGlassesFrameGeometry(layout),
    );
  });
});
