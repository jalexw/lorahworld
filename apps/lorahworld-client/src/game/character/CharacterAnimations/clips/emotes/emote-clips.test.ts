import { describe, expect, test } from "bun:test";
import { getEmoteDefinition, emoteIds } from "@lorahworld/common/Emotes";
import { PlayerModelShape, rigStyleIds, type IPlayerModelShape } from "@lorahworld/common/player";
import { createRigSkeleton, rigPositionOf } from "@/game/character/pose/rig-skeleton";
import { createClipSampler } from "@/game/character/pose/pose-clip";
import { EMOTE_CLIPS } from "@/game/emotes/emote-clips";
import type { AnimationClipConfig } from "../../AnimationClipConfig";
import { EMOTE_CLIP_LOADERS } from "./emote-clip-loaders";
import { getSitHipDrop } from "./sitting";

type EmoteClipId = keyof typeof EMOTE_CLIP_LOADERS;

const SHAPES: readonly IPlayerModelShape[] = rigStyleIds.flatMap((rigStyle) =>
  (["female", "male"] as const).map((bodyType) => new PlayerModelShape({ rigStyle, bodyType })),
);

function load(clip_id: EmoteClipId, shape: IPlayerModelShape): Promise<AnimationClipConfig> {
  return EMOTE_CLIP_LOADERS[clip_id](shape) as Promise<AnimationClipConfig>;
}

/** Sample a clip on the shape's rig mirror at each time, handing over the posed skeleton. */
async function sampleEach(
  clip_id: EmoteClipId,
  shape: IPlayerModelShape,
  times: readonly number[],
  visit: (skeleton: ReturnType<typeof createRigSkeleton>, time: number) => void,
): Promise<void> {
  const skeleton = createRigSkeleton(shape);
  const sampler = createClipSampler(skeleton, await load(clip_id, shape));
  for (const time of times) {
    sampler.sample(time);
    visit(skeleton, time);
  }
  sampler.stop();
}

/** `count` moments evenly through a clip. */
function moments(duration: number, count: number = 24): number[] {
  return Array.from({ length: count + 1 }, (_, i) => (duration * i) / count);
}

const UPPER_BODY_FORBIDDEN = ["body", "legLeft", "legRight", "lowerLegLeft", "lowerLegRight", "footLeft", "footRight"];

describe("emote clips", () => {
  for (const emote_id of emoteIds) {
    const emote = getEmoteDefinition(emote_id);
    const clips = EMOTE_CLIPS[emote_id];

    describe(`'${emote_id}'`, () => {
      test("plays the way the registry says: upper body or whole, once or looped", async () => {
        for (const shape of SHAPES) {
          const clip = await load(clips.clip as EmoteClipId, shape);
          expect(clip.id).toBe(clips.clip);
          expect(clip.upperBody ?? false).toBe(emote.upper_body);
          expect(clip.loop).toBe(emote.playback === "loop");
          if (clips.intro) {
            const intro = await load(clips.intro as EmoteClipId, shape);
            expect(intro.loop).toBe(false);
          }
        }
      });

      if (emote.upper_body) {
        test("an upper-body clip keys nothing below the waist", async () => {
          const clip = await load(clips.clip as EmoteClipId, SHAPES[0]!);
          for (const keyframe of clip.keyframes) {
            for (const part of UPPER_BODY_FORBIDDEN) {
              expect(keyframe.transforms[part]).toBeUndefined();
            }
            expect(keyframe.transforms.torso?.position).toBeUndefined();
          }
        });
      } else {
        test("never puts a foot through the ground, on any build", async () => {
          for (const shape of SHAPES) {
            for (const clip_id of [clips.intro, clips.clip].filter(Boolean) as EmoteClipId[]) {
              const clip = await load(clip_id, shape);
              // Standing emotes keep the feet down (or off the ground in a
              // hop); sitting stretches them out in front, resting on the
              // heels — and sitting down slides them out along the ground
              const floor: number =
                clip_id === "emote_sit"
                  ? 0.0
                  : clip_id === "emote_sit_down"
                    ? -0.05
                    : shape.ankleLeft.y - 0.03;
              await sampleEach(clip_id, shape, moments(clip.duration), (skeleton) => {
                for (const ankle of [skeleton.joints.ankleLeft, skeleton.joints.ankleRight]) {
                  expect(rigPositionOf(ankle).y).toBeGreaterThanOrEqual(floor);
                }
              });
            }
          }
        });
      }
    });
  }

  test("sitting rests the hip ball on the ground, on every build", async () => {
    for (const shape of SHAPES) {
      const clip = await load("emote_sit", shape);
      await sampleEach("emote_sit", shape, moments(clip.duration, 8), (skeleton) => {
        // The hip's pivot is the leg group itself (its position track drops it)
        expect(rigPositionOf(skeleton.legLeft).y).toBeCloseTo(
          shape.torsoBottom.y - getSitHipDrop(shape),
          1,
        );
        expect(shape.torsoBottom.y - getSitHipDrop(shape)).toBeCloseTo(
          shape.rig.legs.hipSphereRadius,
          5,
        );
      });
    }
  });

  test("sitting down ends exactly where sitting begins", async () => {
    for (const shape of SHAPES) {
      const down = await load("emote_sit_down", shape);
      const sit = await load("emote_sit", shape);
      expect(down.keyframes.at(-1)!.transforms).toEqual(sit.keyframes[0]!.transforms);
    }
  });

  test("the clap brings the hands together, and apart again", async () => {
    for (const shape of SHAPES) {
      const gaps: number[] = [];
      // Open at 0.22 s, closed at 0.34 s
      await sampleEach("emote_clap", shape, [0.22, 0.34], (skeleton) => {
        gaps.push(
          rigPositionOf(skeleton.joints.handLeft).distanceTo(rigPositionOf(skeleton.joints.handRight)),
        );
      });
      const [open, closed] = gaps as [number, number];
      expect(closed).toBeLessThan(0.35);
      expect(open - closed).toBeGreaterThan(0.25);
    }
  });

  test("the wave raises the free hand above the shoulder, and the cheer both", async () => {
    for (const shape of SHAPES) {
      await sampleEach("emote_wave", shape, [0.6], (skeleton) => {
        expect(rigPositionOf(skeleton.joints.handLeft).y).toBeGreaterThan(shape.shoulderLeft.y + 0.3);
        // The other hand, holding whatever it holds, stays down
        expect(rigPositionOf(skeleton.joints.handRight).y).toBeLessThan(shape.shoulderRight.y);
      });
      await sampleEach("emote_cheer", shape, [0.58], (skeleton) => {
        expect(rigPositionOf(skeleton.joints.handLeft).y).toBeGreaterThan(shape.shoulderLeft.y + 0.3);
        expect(rigPositionOf(skeleton.joints.handRight).y).toBeGreaterThan(shape.shoulderRight.y + 0.3);
      });
    }
  });
});
