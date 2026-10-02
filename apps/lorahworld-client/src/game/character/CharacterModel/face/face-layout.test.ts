import { describe, expect, test } from "bun:test";
import {
  EYE_SPACING_RANGE,
  resolveFaceFeatures,
  validEyeTypes,
  type EyeType,
} from "@lorahworld/common/player";
import { EYE_FRONT_Z } from "../eye-layout";
import { getEyeStyle } from "../eye-style-registry";
import { createFaceLayout, EYE_DEPTH_SCALE, EYE_PROUD, MOUTH_Y } from "./face-layout";
import { findFaceSurfaceZ } from "./head-surface";

function layout(eyeType: EyeType, eyeSize: number, eyeSpacing: number = 1) {
  return createFaceLayout({
    features: resolveFaceFeatures({ eyeSpacing }),
    eyeType,
    eyeSize,
  });
}

describe("face layout", () => {
  test.each([...validEyeTypes])(
    "%s eyes: sit in the face instead of bulging out of it, at any size",
    (eyeType: EyeType) => {
      for (const eyeSize of [0.5, 1, 1.5, 2]) {
        const face = layout(eyeType, eyeSize);
        const [x, y, z] = face.rightEye.position;
        // The eyeball's front, through its flattened depth
        const eyeFront: number = z + EYE_FRONT_Z * face.rightEye.scale[2];
        const faceSurface: number = findFaceSurfaceZ(face.head.faceField, x, y);
        // The old eye stood a whole radius (0.1 at size 1, 0.2 at size 2)
        // out of the head; now it stands just proud of the face whatever
        // its size...
        expect(eyeFront - faceSurface).toBeCloseTo(EYE_PROUD, 3);
        // ...because it is flattened front to back and set back into its
        // socket as it grows
        expect(face.rightEye.scale[2]).toBeCloseTo(eyeSize * EYE_DEPTH_SCALE);
        expect(z).toBeLessThan(faceSurface);
      }
    },
  );

  test("the eyes mirror each other and turn to follow the face", () => {
    const face = layout("round", 1);
    expect(face.leftEye.position[0]).toBeCloseTo(-face.rightEye.position[0]);
    expect(face.leftEye.position.slice(1)).toEqual(face.rightEye.position.slice(1));
    expect(face.rightEye.rotationY).toBeGreaterThan(0);
    expect(face.leftEye.rotationY).toBeCloseTo(-face.rightEye.rotationY);
  });

  test("eye distance moves the eyes apart, but never into each other", () => {
    const close = layout("round", 1, EYE_SPACING_RANGE.min);
    const wide = layout("round", 1, EYE_SPACING_RANGE.max);
    expect(wide.eyeSocketX).toBeGreaterThan(close.eyeSocketX + 0.05);
    for (const eyeType of validEyeTypes) {
      const reach: number = getEyeStyle(eyeType).extent * 2;
      const huge = layout(eyeType, 2, EYE_SPACING_RANGE.min);
      // Even huge, close-set eyes leave the bridge of the nose between them
      expect(huge.eyeSocketX - reach).toBeGreaterThan(0.02);
    }
  });

  test("the brows arch above the eyes, on the skin", () => {
    for (const eyeSize of [0.5, 1, 1.5]) {
      const face = layout("oval", eyeSize);
      const eyeTop: number = face.eyeSocketY + getEyeStyle("oval").extent * eyeSize;
      for (const [x, y, z] of face.rightBrow) {
        expect(y).toBeGreaterThan(eyeTop);
        expect(z - face.surfaceZ(x, y)).toBeGreaterThan(0);
        expect(z - face.surfaceZ(x, y)).toBeLessThan(0.02);
      }
      // Inner end first, arching up in the middle
      const middle = face.rightBrow[Math.floor(face.rightBrow.length / 2)]!;
      expect(middle[1]).toBeGreaterThan(face.rightBrow[0]![1]);
      expect(face.rightBrow[0]![0]).toBeLessThan(face.rightBrow.at(-1)![0]);
    }
  });

  test("the mouth sits on the face between the nose and the chin", () => {
    const face = layout("round", 1);
    const [x, y, z] = face.mouth;
    expect(x).toBe(0);
    expect(y).toBe(MOUTH_Y);
    expect(z).toBeCloseTo(face.surfaceZ(0, MOUTH_Y), 5);
    expect(y).toBeLessThan(face.eyeSocketY - 0.3);
  });
});
