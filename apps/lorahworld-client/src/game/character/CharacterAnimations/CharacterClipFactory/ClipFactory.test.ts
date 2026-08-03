import { describe, expect, test } from "bun:test";
import idle from "@/game/character/CharacterAnimations/clips/idle";
import walking from "@/game/character/CharacterAnimations/clips/walking";
import jumping from "@/game/character/CharacterAnimations/clips/jumping";
import type { AnimationClipConfig } from "@/game/character/CharacterAnimations/AnimationClipConfig";

import CharacterClipFactory from "./CharacterClipFactory";

describe("ClipFactory", () => {
  test("can create 'idle' clip", () => {
    const idleClip = CharacterClipFactory.createClip(idle);
    expect(idleClip.tracks).toBeArray();
    expect(idleClip.tracks.length).toBeGreaterThan(0);
    expect(idleClip.duration).toBe(idle.duration);
  });

  test("can create 'walking' clip", () => {
    const walkingClip = CharacterClipFactory.createClip(walking);
    expect(walkingClip.tracks).toBeArray();
    expect(walkingClip.duration).toBe(walking.duration);
  });

  test("'walking' clip animates both legs, lower legs, arms, and the torso", () => {
    const walkingClip = CharacterClipFactory.createClip(walking);
    const trackNames = walkingClip.tracks.map((track) => track.name);
    for (const part of [
      "legLeft",
      "legRight",
      "lowerLegLeft",
      "lowerLegRight",
      "armLeft",
      "armRight",
      "torso",
    ]) {
      expect(trackNames).toContain(`${part}.quaternion`);
    }
    expect(trackNames).toContain("torso.position");
  });

  test("'jumping' clip animates the whole body, not just the torso", () => {
    const jumpingClip = CharacterClipFactory.createClip(jumping);
    const trackNames = jumpingClip.tracks.map((track) => track.name);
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
    // Each rotation track should carry every keyframe of the clip
    for (const track of jumpingClip.tracks) {
      if (track.name.endsWith(".quaternion")) {
        expect(track.times.length).toBe(jumping.keyframes.length);
      }
    }
  });

  test("creates tracks for parts missing from the first keyframe", () => {
    const config: AnimationClipConfig<"test"> = {
      id: "test",
      label: "Test",
      duration: 1.0,
      loop: true,
      keyframes: [
        { time: 0, transforms: { torso: { position: [0, 0, 0] } } },
        { time: 1.0, transforms: { armLeft: { rotation: [1, 0, 0] } } },
      ],
    };
    const clip = CharacterClipFactory.createClip(config);
    const trackNames = clip.tracks.map((track) => track.name);
    expect(trackNames).toContain("armLeft.quaternion");
  });

  test("only samples a property at keyframes that specify it", () => {
    const config: AnimationClipConfig<"test"> = {
      id: "test",
      label: "Test",
      duration: 2.0,
      loop: true,
      keyframes: [
        {
          time: 0,
          transforms: { torso: { position: [0, 1, 0], rotation: [1, 0, 0] } },
        },
        { time: 1.0, transforms: { torso: { rotation: [0, 1, 0] } } },
        {
          time: 2.0,
          transforms: { torso: { position: [0, 2, 0], rotation: [1, 0, 0] } },
        },
      ],
    };
    const clip = CharacterClipFactory.createClip(config);
    const positionTrack = clip.tracks.find(
      (track) => track.name === "torso.position",
    );
    const rotationTrack = clip.tracks.find(
      (track) => track.name === "torso.quaternion",
    );
    // The middle keyframe omits position, so it should not inject a
    // default [0, 0, 0] there
    expect(positionTrack).toBeDefined();
    expect(Array.from(positionTrack!.times)).toEqual([0, 2.0]);
    expect(rotationTrack).toBeDefined();
    expect(Array.from(rotationTrack!.times)).toEqual([0, 1.0, 2.0]);
  });
});
