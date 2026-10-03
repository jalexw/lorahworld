import { describe, expect, test } from "bun:test";
import { resolveFaceFeatures } from "@lorahworld/common/player";
import { BLUSH_LIFT } from "./blush-geometry";
import { createFaceModel } from "./face-model";
import { FRECKLE_LIFT, FRECKLE_SPOTS, getFreckleOrigin } from "./freckle-geometry";

describe("freckles", () => {
  const model = createFaceModel({
    features: resolveFaceFeatures({ freckles: 1 }),
    eyeType: "round",
    eyeSize: 1,
  });

  test("are scattered across both cheeks under the eyes, mirrored", () => {
    const [x, y] = getFreckleOrigin(model.layout);
    for (const spot of FRECKLE_SPOTS) {
      // Under the eye, on the cheek, clear of the nose and the mouth
      expect(y + spot.y + spot.radius).toBeLessThan(model.layout.eyeSocketY - model.layout.eyeReach);
      expect(x + spot.x - spot.radius).toBeGreaterThan(0.1);
      expect(y + spot.y).toBeGreaterThan(model.layout.mouth[1]);
    }
    const positions = model.frecklesGeometry.getAttribute("position");
    let left: number = 0;
    let right: number = 0;
    for (let index = 0; index < positions.count; index++) {
      if (positions.getX(index) > 0) right++;
      else left++;
    }
    expect(left).toBe(right);
  });

  test("float just off the skin, over the blush", () => {
    expect(FRECKLE_LIFT).toBeGreaterThan(BLUSH_LIFT);
    const positions = model.frecklesGeometry.getAttribute("position");
    for (let index = 0; index < positions.count; index++) {
      const x: number = positions.getX(index);
      const y: number = positions.getY(index);
      const lift: number = positions.getZ(index) - model.layout.surfaceZ(x, y);
      expect(lift).toBeGreaterThan(0);
      expect(lift).toBeLessThan(FRECKLE_LIFT + 1e-4);
    }
  });
});
