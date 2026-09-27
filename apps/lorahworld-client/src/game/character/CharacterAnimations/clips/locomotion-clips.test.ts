import { describe, expect, test } from "bun:test";
import { SPRINT_SPEED_MULTIPLIER, WALK_SPEED } from "@lorahworld/common/physics";
import type { AnimationClipConfig } from "@/game/character/CharacterAnimations/AnimationClipConfig";
import CharacterClipFactory from "@/game/character/CharacterAnimations/CharacterClipFactory";
import idle from "./idle";
import jumping from "./jumping";
import crouching from "./crouching";
import walking from "./walking";
import running from "./running";
import sprinting from "./sprinting";
import crouchWalking from "./crouch-walking";

/** Every clip the animation controller plays at a speed-matched rate. */
const LOCOMOTION_CLIPS: readonly AnimationClipConfig[] = [
  crouchWalking,
  walking,
  running,
  sprinting,
];

function hipSwingAt(
  clip: AnimationClipConfig,
  part: "legLeft" | "legRight",
  keyframeIndex: number,
): number {
  const rotation = clip.keyframes[keyframeIndex]?.transforms[part]?.rotation;
  if (!rotation) {
    throw new Error(`'${clip.id}' has no ${part} rotation at ${keyframeIndex}`);
  }
  return rotation[0];
}

describe("locomotion clips", () => {
  test("each declares the ground speed it is drawn for, slowest to fastest", () => {
    for (const clip of LOCOMOTION_CLIPS) {
      expect(clip.groundSpeed).toBeGreaterThan(0);
    }
    const speeds: number[] = LOCOMOTION_CLIPS.map((clip) => clip.groundSpeed!);
    expect(speeds).toEqual([...speeds].sort((a, b) => a - b));
  });

  test("the jog and the sprint are drawn for the speeds a player moves at", () => {
    expect(running.groundSpeed).toBe(WALK_SPEED);
    expect(sprinting.groundSpeed).toBeCloseTo(
      WALK_SPEED * SPRINT_SPEED_MULTIPLIER,
      10,
    );
  });

  test("clips that are not locomotion play at their authored speed", () => {
    for (const clip of [idle, jumping, crouching]) {
      expect(clip.groundSpeed).toBeUndefined();
    }
  });

  test("each starts with the left foot in front, so their phases line up", () => {
    // The controller carries the stride's phase across a switch between
    // two of these clips; that only keeps the feet in step if every one of
    // them agrees on which foot leads at the top of the cycle
    for (const clip of LOCOMOTION_CLIPS) {
      expect(hipSwingAt(clip, "legLeft", 0)).toBeLessThan(
        hipSwingAt(clip, "legRight", 0),
      );
    }
  });

  test("each loops seamlessly", () => {
    for (const clip of LOCOMOTION_CLIPS) {
      const first = clip.keyframes[0]!;
      const last = clip.keyframes[clip.keyframes.length - 1]!;
      expect(clip.loop).toBe(true);
      expect(last.time).toBe(clip.duration);
      expect(last.transforms).toEqual(first.transforms);
    }
  });
});

describe("'sprinting' clip", () => {
  test("animates the whole body and lifts off at mid-stride", () => {
    const clip = CharacterClipFactory.createClip(sprinting);
    expect(clip.duration).toBe(sprinting.duration);
    const trackNames = clip.tracks.map((track) => track.name);
    for (const part of [
      "legLeft",
      "legRight",
      "lowerLegLeft",
      "lowerLegRight",
      "armLeft",
      "armRight",
      "lowerArmLeft",
      "lowerArmRight",
      "torso",
      "head",
    ]) {
      expect(trackNames).toContain(`${part}.quaternion`);
    }
    for (const part of ["torso", "legLeft", "legRight"]) {
      expect(trackNames).toContain(`${part}.position`);
    }
    for (const track of clip.tracks) {
      expect(track.times.length).toBe(sprinting.keyframes.length);
    }
  });

  test("is a harder effort than the jog: a quicker cycle, a deeper lean, a longer stride", () => {
    expect(sprinting.duration).toBeLessThan(running.duration);
    const lean = (clip: AnimationClipConfig): number =>
      clip.keyframes[0]!.transforms.torso!.rotation![0];
    expect(lean(sprinting)).toBeGreaterThan(lean(running));
    const stride = (clip: AnimationClipConfig): number =>
      hipSwingAt(clip, "legRight", 0) - hipSwingAt(clip, "legLeft", 0);
    expect(stride(sprinting)).toBeGreaterThan(stride(running));
  });
});
