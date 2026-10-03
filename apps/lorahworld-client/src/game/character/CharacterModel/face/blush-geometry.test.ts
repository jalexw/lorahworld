import { describe, expect, test } from "bun:test";
import { resolveFaceFeatures } from "@lorahworld/common/player";
import {
  BLUSH_LIFT,
  BLUSH_RADII,
  blushFalloff,
  createBlushDiscGeometry,
  getBlushCenter,
} from "./blush-geometry";
import { createFaceLayout } from "./face-layout";
import { createFaceModel, faceModelKey } from "./face-model";
import { getFaceColors } from "./face-colors";

function layout(eyeSize: number = 1) {
  return createFaceLayout({ features: resolveFaceFeatures(null), eyeType: "round", eyeSize });
}

describe("the cheeks' blush", () => {
  test("fades from a solid middle out to nothing at its edge", () => {
    expect(blushFalloff(0)).toBe(1);
    expect(blushFalloff(0.2)).toBe(1);
    expect(blushFalloff(0.6)).toBeLessThan(1);
    expect(blushFalloff(0.6)).toBeGreaterThan(0);
    expect(blushFalloff(1)).toBe(0);

    const disc = createBlushDiscGeometry();
    const colors = disc.getAttribute("color");
    expect(colors.itemSize).toBe(4);
    disc.computeBoundingBox();
    expect(disc.boundingBox!.max.x).toBeCloseTo(BLUSH_RADII.x, 5);
    expect(disc.boundingBox!.max.y).toBeCloseTo(BLUSH_RADII.y, 5);
    // A wide oval, standing just off the skin
    expect(BLUSH_RADII.x).toBeGreaterThan(BLUSH_RADII.y);
    expect(disc.boundingBox!.max.z).toBeCloseTo(BLUSH_LIFT, 5);
  });

  test("sits on each cheek under and outside the eye, clear of the eye however big", () => {
    for (const eyeSize of [0.5, 1, 1.5]) {
      const face = layout(eyeSize);
      const [x, y] = getBlushCenter(face);
      expect(x).toBeGreaterThan(face.eyeSocketX);
      // Its top stays below the bottom of the eye
      expect(y + BLUSH_RADII.y).toBeLessThan(face.eyeSocketY - face.eyeReach + 0.02);
      // ...and above the mouth's corners, on the cheek
      expect(y).toBeGreaterThan(face.mouth[1] - 0.05);
    }
  });

  test("is wrapped onto the face, both cheeks mirrored", () => {
    const model = createFaceModel({ features: resolveFaceFeatures(null), eyeType: "round", eyeSize: 1 });
    const positions = model.blushGeometry.getAttribute("position");
    let left: number = 0;
    let right: number = 0;
    for (let index = 0; index < positions.count; index++) {
      const x: number = positions.getX(index);
      const y: number = positions.getY(index);
      const z: number = positions.getZ(index);
      const lift: number = z - model.layout.surfaceZ(x, y);
      expect(lift).toBeGreaterThan(0);
      expect(lift).toBeLessThan(BLUSH_LIFT + 1e-4);
      if (x > 0) right++;
      else left++;
    }
    expect(left).toBe(right);
  });

  test("its strength is not part of the face's shape, and its colour follows the skin", () => {
    const features = resolveFaceFeatures({ blush: 0.2 });
    const input = { features, eyeType: "round" as const, eyeSize: 1 };
    expect(faceModelKey(input)).toBe(
      faceModelKey({ ...input, features: { ...features, blush: 0.9 } }),
    );
    expect(getFaceColors("#fdbcb4", "#000000").blush).not.toBe(
      getFaceColors("#8d5524", "#000000").blush,
    );
  });
});
