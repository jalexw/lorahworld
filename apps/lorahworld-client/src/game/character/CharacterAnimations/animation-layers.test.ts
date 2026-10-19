import { describe, expect, test } from "bun:test";
import running from "./clips/running";
import walking from "./clips/walking";
import bowDrawing from "./clips/bow-drawing";
import bowRelease from "./clips/bow-release";
import attacking from "./clips/attacking";
import CharacterClipFactory from "./CharacterClipFactory";
import {
  isLowerBodyTrackName,
  isUpperBodyClipConfig,
  lowerBodyActionKey,
  upperBodyClipTouchesOnlyUpperBody,
} from "./animation-layers";
import { pickAnimationLayers } from "./animation-layer-pick";

describe("Animation layers", () => {
  test("the legs and the torso's bob are the lower body; everything else is the upper", () => {
    for (const name of [
      "legLeft.quaternion",
      "legRight.position",
      "lowerLegLeft.quaternion",
      "footRight.quaternion",
      "torso.position",
    ]) {
      expect(isLowerBodyTrackName(name)).toBeTrue();
    }
    for (const name of [
      "torso.quaternion",
      "head.quaternion",
      "armLeft.quaternion",
      "lowerArmRight.quaternion",
      "handRight.quaternion",
      // The whole body is neither half's: a lower-body variant leaves it be
      "body.quaternion",
      "body.position",
    ]) {
      expect(isLowerBodyTrackName(name)).toBeFalse();
    }
  });

  test("an upper-body clip may not spin or lift the whole body", () => {
    expect(
      upperBodyClipTouchesOnlyUpperBody({
        ...bowDrawing,
        keyframes: [{ time: 0, transforms: { body: { rotation: [0, 1, 0] } } }],
      }),
    ).toBeFalse();
  });

  test("a movement clip's lower-body variant keeps only its legs and bob", () => {
    const clip = CharacterClipFactory.createClip(running, {
      name: lowerBodyActionKey("running"),
      trackFilter: isLowerBodyTrackName,
    });
    expect(clip.name).toBe("running:lower_body");
    const names = clip.tracks.map((track) => track.name);
    expect(names).toContain("legLeft.quaternion");
    expect(names).toContain("torso.position");
    expect(names).not.toContain("torso.quaternion");
    expect(names).not.toContain("armRight.quaternion");
    expect(clip.duration).toBe(running.duration);
  });

  test("the bow clips are upper-body clips that never touch the legs", () => {
    for (const clip of [bowDrawing, bowRelease]) {
      expect(isUpperBodyClipConfig(clip)).toBeTrue();
      expect(upperBodyClipTouchesOnlyUpperBody(clip)).toBeTrue();
      expect(clip.loop).toBeFalse();
      expect(clip.carriesHeldItem).toBeFalse();
    }
    expect(isUpperBodyClipConfig(attacking)).toBeFalse();
    expect(isUpperBodyClipConfig(walking)).toBeFalse();
  });

  test("the release starts from the draw's full-draw pose", () => {
    const fullDraw = bowDrawing.keyframes[bowDrawing.keyframes.length - 1]!;
    expect(fullDraw.time).toBe(bowDrawing.duration);
    expect(bowRelease.keyframes[0]!.transforms).toEqual(fullDraw.transforms);
  });

  test("a leg track in an upper-body clip is caught", () => {
    expect(
      upperBodyClipTouchesOnlyUpperBody({
        ...bowDrawing,
        keyframes: [{ time: 0, transforms: { legLeft: { rotation: [1, 0, 0] } } }],
      }),
    ).toBeFalse();
    expect(
      upperBodyClipTouchesOnlyUpperBody({
        ...bowDrawing,
        keyframes: [{ time: 0, transforms: { torso: { position: [0, 1, 0] } } }],
      }),
    ).toBeFalse();
  });
});

describe("pickAnimationLayers", () => {
  const isUpper = (clip_id: string): boolean => clip_id.startsWith("bow_");

  test("the movement clip alone when nothing else plays", () => {
    expect(pickAnimationLayers("running", null, isUpper)).toEqual({
      base: "running",
      baseMovement: "running",
      upper: null,
    });
  });

  test("a full-body one-shot takes the whole body", () => {
    expect(pickAnimationLayers("running", "attacking", isUpper)).toEqual({
      base: "attacking",
      baseMovement: null,
      upper: null,
    });
  });

  test("an upper-body one-shot plays over the movement clip's legs", () => {
    expect(pickAnimationLayers("walking", "bow_drawing", isUpper)).toEqual({
      base: "walking:lower_body",
      baseMovement: "walking",
      upper: "bow_drawing",
    });
  });
});
