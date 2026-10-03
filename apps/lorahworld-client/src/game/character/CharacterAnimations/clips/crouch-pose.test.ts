import { describe, expect, test } from "bun:test";
import {
  PlayerModelShape,
  rigStyleIds,
  type IPlayerModelShape,
} from "@lorahworld/common/player";
import type { AnimationClipConfig } from "../AnimationClipConfig";
import crouching, { createCrouchingClip } from "./crouching";
import crouchWalking, { createCrouchWalkingClip } from "./crouch-walking";

/**
 * Where a keyframe puts the ankle above the ground: the hip, dropped by the
 * leg's own position track, minus what each rotated segment gives back
 * vertically. The lower leg rotates at the knee, so its world angle is its
 * own rotation plus the thigh's.
 */
function ankleHeight(
  shape: IPlayerModelShape,
  keyframe: AnimationClipConfig["keyframes"][number],
  side: "Left" | "Right",
): number {
  // The rig's leg segments, read off the model's own joints rather than
  // duplicated here, so a reshaped character re-checks the crouch poses
  const HIP_HEIGHT: number = shape.hipLeft.y;
  const FEMUR_LENGTH: number = shape.hipLeft.y - shape.kneeLeft.y;
  const SHIN_LENGTH: number = shape.kneeLeft.y - shape.ankleLeft.y;
  const leg = keyframe.transforms[`leg${side}`];
  const lowerLeg = keyframe.transforms[`lowerLeg${side}`];
  if (!leg?.rotation || !leg.position || !lowerLeg?.rotation) {
    throw new Error(
      `Crouch keyframe at t=${keyframe.time} is missing leg${side} position/rotation tracks`,
    );
  }
  const thighAngle: number = leg.rotation[0];
  const shinAngle: number = thighAngle + lowerLeg.rotation[0];
  return (
    HIP_HEIGHT +
    leg.position[1] -
    FEMUR_LENGTH * Math.cos(thighAngle) -
    SHIN_LENGTH * Math.cos(shinAngle)
  );
}

const CROUCH_CLIPS: readonly AnimationClipConfig[] = [
  crouching,
  crouchWalking,
];

const CROUCH_CLIP_FACTORIES = [createCrouchingClip, createCrouchWalkingClip];

describe("crouch poses", () => {
  for (const clip of CROUCH_CLIPS) {
    describe(`'${clip.id}'`, () => {
      test("keeps both feet on the ground in every keyframe, on every rig style", () => {
        for (const rigStyle of rigStyleIds) {
          const shape = new PlayerModelShape({ rigStyle });
          for (const factory of CROUCH_CLIP_FACTORIES) {
            const built = factory(shape);
            if (built.id !== clip.id) continue;
            for (const keyframe of built.keyframes) {
              for (const side of ["Left", "Right"] as const) {
                // The bent legs give the hips back exactly what the position
                // tracks take off, so the character squats instead of sinking
                // into the terrain or hovering above it — on the petite
                // build's shorter legs as much as on the classic rig's
                expect(ankleHeight(shape, keyframe, side)).toBeCloseTo(
                  shape.ankleLeft.y,
                  2,
                );
              }
            }
          }
        }
      });

      test("the default export is the classic rig's build", () => {
        const classic = new PlayerModelShape({ rigStyle: "classic" });
        for (const factory of CROUCH_CLIP_FACTORIES) {
          const built = factory(classic);
          if (built.id !== clip.id) continue;
          expect(clip.keyframes[0]?.transforms.torso?.position).toEqual(
            built.keyframes[0]?.transforms.torso?.position as never,
          );
        }
        // A shorter-legged rig squats less far in absolute units
        const petite = createCrouchingClip(new PlayerModelShape({ rigStyle: "petite" }));
        expect(petite.keyframes[0]!.transforms.torso!.position![1]).toBeGreaterThan(
          crouching.keyframes[0]!.transforms.torso!.position![1],
        );
      });

      test("drops the torso and both legs by the same amount", () => {
        for (const keyframe of clip.keyframes) {
          const torsoDrop = keyframe.transforms.torso?.position?.[1];
          const legLeftDrop = keyframe.transforms.legLeft?.position?.[1];
          const legRightDrop = keyframe.transforms.legRight?.position?.[1];
          expect(torsoDrop).toBeDefined();
          // The legs are siblings of the torso in the rig, so the hips only
          // stay in one piece if all three move together
          expect(legLeftDrop).toBeCloseTo(torsoDrop as number, 1);
          expect(legRightDrop).toBeCloseTo(torsoDrop as number, 1);
          expect(torsoDrop as number).toBeLessThan(0);
        }
      });

      test("loops seamlessly and stays crouched throughout", () => {
        const first = clip.keyframes[0];
        const last = clip.keyframes[clip.keyframes.length - 1];
        expect(clip.loop).toBe(true);
        expect(first?.time).toBe(0);
        expect(last?.time).toBe(clip.duration);
        expect(last?.transforms).toEqual(first?.transforms as never);
      });
    });
  }

  test("the crouch walk strides while the stationary crouch holds still", () => {
    const thighAngles = (clip: AnimationClipConfig): number[] =>
      clip.keyframes.map(
        (keyframe) => keyframe.transforms.legLeft?.rotation?.[0] ?? 0,
      );

    const walkSwing =
      Math.max(...thighAngles(crouchWalking)) -
      Math.min(...thighAngles(crouchWalking));
    const idleSwing =
      Math.max(...thighAngles(crouching)) -
      Math.min(...thighAngles(crouching));

    expect(walkSwing).toBeGreaterThan(0.3);
    expect(idleSwing).toBeLessThan(0.05);
  });
});
