import { describe, expect, test } from "bun:test";
import {
  CHARACTER_HEIGHT_SCALE,
  PlayerModelShape,
} from "@lorahworld/common/player";
import {
  CHARACTER_PREVIEW_CAMERA_POSITION,
  getCharacterPreviewFocusHeight,
  getCharacterPreviewOrbitTarget,
} from "./character-preview-framing";

const shape = new PlayerModelShape();

describe("getCharacterPreviewFocusHeight", () => {
  test("aims halfway up the torso of a default-height character", () => {
    const focusY: number = getCharacterPreviewFocusHeight();
    expect(focusY).toBeCloseTo(
      (shape.torsoBottom.y + shape.torsoTop.y) / 2,
      10,
    );
    // Well clear of the feet at the origin, and below the head.
    expect(focusY).toBeGreaterThan(shape.hipLeft.y);
    expect(focusY).toBeLessThan(shape.head.y);
  });

  test("scales with the character's height", () => {
    const base: number = getCharacterPreviewFocusHeight();
    expect(
      getCharacterPreviewFocusHeight({ height: CHARACTER_HEIGHT_SCALE.max }),
    ).toBeCloseTo(base * CHARACTER_HEIGHT_SCALE.max, 10);
    expect(
      getCharacterPreviewFocusHeight({ height: CHARACTER_HEIGHT_SCALE.min }),
    ).toBeCloseTo(base * CHARACTER_HEIGHT_SCALE.min, 10);
  });

  test("falls back to the default height scale for missing or invalid heights", () => {
    const base: number = getCharacterPreviewFocusHeight();
    expect(getCharacterPreviewFocusHeight(null)).toBeCloseTo(base, 10);
    expect(getCharacterPreviewFocusHeight({})).toBeCloseTo(base, 10);
    expect(getCharacterPreviewFocusHeight({ height: NaN })).toBeCloseTo(
      base,
      10,
    );
    // Out-of-bounds heights clamp, as the rendered model does.
    expect(getCharacterPreviewFocusHeight({ height: 99 })).toBeCloseTo(
      base * CHARACTER_HEIGHT_SCALE.max,
      10,
    );
  });
});

describe("getCharacterPreviewOrbitTarget", () => {
  test("is on the model's centre line at the torso middle", () => {
    const [x, y, z] = getCharacterPreviewOrbitTarget({ height: 1.1 });
    expect(x).toBe(0);
    expect(z).toBe(0);
    expect(y).toBeCloseTo(getCharacterPreviewFocusHeight({ height: 1.1 }), 10);
  });
});

describe("CHARACTER_PREVIEW_CAMERA_POSITION", () => {
  test("sits back from the character and looks slightly down at the torso", () => {
    const [x, y, z] = CHARACTER_PREVIEW_CAMERA_POSITION;
    expect(x).toBe(0);
    expect(z).toBeGreaterThan(0);
    expect(y).toBeGreaterThan(getCharacterPreviewFocusHeight());
    // Not so high that the character is viewed from above: the drop to the
    // torso is a fraction of how far back the camera stands.
    expect(y - getCharacterPreviewFocusHeight()).toBeLessThan(z / 2);
  });

  test("frames the whole character, feet to head", () => {
    const [, cameraY, cameraZ] = CHARACTER_PREVIEW_CAMERA_POSITION;
    const focusY: number = getCharacterPreviewFocusHeight();
    // The camera is aimed at the torso middle: the head should sit above that
    // aim line by about as much as the feet sit below it, so neither end of
    // the character crowds an edge of the viewport.
    const angleTo = (y: number): number =>
      Math.atan2(y - cameraY, cameraZ);
    const aimAngle: number = angleTo(focusY);
    const aboveCentre: number = angleTo(shape.head.y) - aimAngle;
    const belowCentre: number = aimAngle - angleTo(0);
    expect(aboveCentre).toBeGreaterThan(0);
    expect(belowCentre).toBeGreaterThan(0);
    expect(Math.abs(aboveCentre - belowCentre)).toBeLessThan(0.1);
  });
});
