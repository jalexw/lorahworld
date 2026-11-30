import { describe, expect, test } from "bun:test";
import { SWIM_FLOAT_SUBMERSION } from "@lorahworld/common/physics";
import { createPlayerModelShape, type IPlayerModelShape } from "@lorahworld/common/player";
import type { AnimationClipConfig } from "@/game/character/CharacterAnimations/AnimationClipConfig";
import treadingWater from "./treading-water";
import { createSwimmingClip } from "./swimming";
import { createSwimmingFastClip } from "./swimming-fast";
import { BREASTSTROKE_LEAN, CRAWL_LEAN, placedHeight, swimBodyPlacement } from "./swim-poses";

const SHAPES: readonly IPlayerModelShape[] = (["classic", "petite"] as const).map((rigStyle) =>
  createPlayerModelShape({ rigStyle }),
);

function clipsFor(shape: IPlayerModelShape): AnimationClipConfig[] {
  return [treadingWater, createSwimmingClip(shape), createSwimmingFastClip(shape)];
}

describe("swimming clips", () => {
  test("each loops seamlessly, keying the same parts throughout", () => {
    for (const shape of SHAPES) {
      for (const clip of clipsFor(shape)) {
        const first = clip.keyframes[0]!;
        const last = clip.keyframes[clip.keyframes.length - 1]!;
        expect(clip.loop).toBe(true);
        expect(last.time).toBe(clip.duration);
        expect(last.transforms).toEqual(first.transforms);
        const parts = Object.keys(first.transforms).sort();
        for (const keyframe of clip.keyframes) {
          expect(Object.keys(keyframe.transforms).sort()).toEqual(parts);
        }
        expect(parts).toContain("body");
        expect(clip.carriesHeldItem).toBe(false);
      }
    }
  });

  test("the strokes keep the eyes over the water and the hips under it, on every rig", () => {
    for (const shape of SHAPES) {
      const waterline = SWIM_FLOAT_SUBMERSION * shape.top.y;
      for (const lean of [BREASTSTROKE_LEAN, CRAWL_LEAN]) {
        const placement = swimBodyPlacement(shape, lean);
        expect(placedHeight(placement, shape.eyes.y)).toBeGreaterThan(waterline + 0.1);
        expect(placedHeight(placement, shape.torsoBottom.y)).toBeLessThan(waterline);
        expect(placedHeight(placement, 0)).toBeLessThan(waterline);
      }
      // Treading water upright, the waterline is at the neck: the head clear
      expect(waterline).toBeGreaterThan(shape.torsoTop.y);
      expect(waterline).toBeLessThan(shape.eyes.y);
    }
  });

  test("the strokes are drawn for the swimming speeds, the crawl the faster", () => {
    const shape = SHAPES[0]!;
    const breaststroke = createSwimmingClip(shape);
    const crawl = createSwimmingFastClip(shape);
    expect(breaststroke.groundSpeed).toBeGreaterThan(0);
    expect(crawl.groundSpeed!).toBeGreaterThan(breaststroke.groundSpeed!);
    // Like every locomotion clip, the left leg leads at the top of the cycle
    for (const clip of [breaststroke, crawl]) {
      const legs = clip.keyframes[0]!.transforms;
      expect(legs.legLeft!.rotation![0]).toBeLessThan(legs.legRight!.rotation![0]);
    }
  });
});
