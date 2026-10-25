import { describe, expect, test } from "bun:test";
import { Matrix4, Vector3 } from "three";
import {
  createShadowCameraPlacement,
  placeShadowCamera,
  SHADOW_CAMERA_DISTANCE,
  SHADOW_DIRECTION_STEP_RADIANS,
  shadowFocus,
  shadowViewBasis,
  stepLightDirection,
} from "./shadow-frustum";

const LOW_SUN = new Vector3(0.9, 0.2, 0.35).normalize();
const EXTENT = 50;
const MAP = 2048;
const TEXEL = EXTENT / MAP;

describe("shadowViewBasis", () => {
  test("matches the basis three.js gives a camera looking along the light", () => {
    const right = new Vector3();
    const up = new Vector3();
    shadowViewBasis(LOW_SUN, right, up);
    const look = new Matrix4().lookAt(LOW_SUN, new Vector3(), new Vector3(0, 1, 0));
    const x = new Vector3();
    const y = new Vector3();
    const z = new Vector3();
    look.extractBasis(x, y, z);
    expect(right.distanceTo(x)).toBeLessThan(1e-9);
    expect(up.distanceTo(y)).toBeLessThan(1e-9);
    expect(z.distanceTo(LOW_SUN)).toBeLessThan(1e-9);
  });
});

describe("placeShadowCamera", () => {
  test("stands toward the light from its target, which sits within a texel of the focus", () => {
    const focus = new Vector3(123.4, 7.2, -56.7);
    const placement = placeShadowCamera(LOW_SUN, focus, EXTENT, MAP, createShadowCameraPlacement());
    const offset = placement.position.clone().sub(placement.target);
    expect(offset.length()).toBeCloseTo(SHADOW_CAMERA_DISTANCE, 6);
    expect(offset.normalize().distanceTo(LOW_SUN)).toBeLessThan(1e-9);
    expect(placement.target.distanceTo(focus)).toBeLessThan(TEXEL);
  });

  test("moves only by whole texels in its view plane as the focus wanders", () => {
    const right = new Vector3();
    const up = new Vector3();
    shadowViewBasis(LOW_SUN, right, up);
    const placement = createShadowCameraPlacement();
    for (let i = 0; i < 50; i++) {
      const focus = new Vector3(i * 0.37 - 4, Math.sin(i) * 3, i * -0.81 + 2);
      placeShadowCamera(LOW_SUN, focus, EXTENT, MAP, placement);
      for (const axis of [right, up]) {
        const texels: number = placement.position.dot(axis) / TEXEL;
        expect(Math.abs(texels - Math.round(texels))).toBeLessThan(1e-6);
      }
    }
  });

  test("holds still while the focus moves less than a texel", () => {
    const a = placeShadowCamera(LOW_SUN, new Vector3(10, 0, 10), EXTENT, MAP, createShadowCameraPlacement());
    const before = a.position.clone();
    // Along the light (depth) moves nothing on the map; across, a fifth of a texel
    placeShadowCamera(LOW_SUN, new Vector3(10, 0, 10).addScaledVector(LOW_SUN, 3), EXTENT, MAP, a);
    const right = new Vector3();
    shadowViewBasis(LOW_SUN, right, new Vector3());
    const drift = a.position.clone().sub(before);
    expect(Math.abs(drift.dot(right))).toBeLessThan(1e-9);
  });
});

describe("shadowFocus", () => {
  test("sits ahead of the camera along its flattened view, on the ground", () => {
    const focus = shadowFocus(
      new Vector3(5, 20, 5),
      new Vector3(0, -0.6, -0.8),
      2,
      EXTENT,
      new Vector3(),
    );
    expect(focus.y).toBe(2);
    expect(focus.x).toBeCloseTo(5, 9);
    expect(focus.z).toBeLessThan(5);
  });

  test("looking straight down centres it under the camera", () => {
    const focus = shadowFocus(new Vector3(5, 20, 5), new Vector3(0, -1, 0), 0, EXTENT, new Vector3());
    expect(focus.x).toBe(5);
    expect(focus.z).toBe(5);
  });
});

describe("stepLightDirection", () => {
  test("ignores turns smaller than the step and follows bigger ones", () => {
    const current = new Vector3(0, 1, 0);
    const nudge = new Vector3(Math.sin(SHADOW_DIRECTION_STEP_RADIANS / 2), 1, 0).normalize();
    expect(stepLightDirection(current, nudge)).toBe(false);
    expect(current.y).toBe(1);
    const turn = new Vector3(Math.sin(SHADOW_DIRECTION_STEP_RADIANS * 3), 1, 0).normalize();
    expect(stepLightDirection(current, turn)).toBe(true);
    expect(current.distanceTo(turn)).toBe(0);
  });
});
