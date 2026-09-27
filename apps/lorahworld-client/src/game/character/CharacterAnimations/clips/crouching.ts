"use client";

import type { AnimationClipConfig } from "@/game/character";
import {
  CROUCH_KNEE_BEND_RADIANS,
  CROUCH_THIGH_ROTATION_RADIANS,
  getCrouchHipDrop,
  PlayerModelShape,
  type IPlayerModelShape,
} from "@lorahworld/common/player";

// Stationary crouch: a held squat with a slow breathing cycle on top, the
// counterpart of `idle` for a crouching player.
//
// Sign conventions match the other clips (the character faces +Z):
// - legs pivot at the hip: negative rotation.x swings the thigh forward
// - lower legs pivot at the knee: positive rotation.x folds the shin back
// - feet pivot at the shoe: negative rotation.x counter-rotates the sole flat
//   against the tilted shin, so the character squats onto their feet instead
//   of digging their heels in
// - torso: positive rotation.x leans forward; position.y drops the hips
//
// The legs are siblings of the torso in the rig, so lowering the hips means
// dropping the torso *and* both legs by the same amount. The pose is built so
// the feet land back on the ground once the legs bend: with the thigh 1.1 rad
// forward and the shin 0.75 rad back (1.85 rad of knee bend), the ankles of
// the classic rig rise by 0.6 - 0.3*(cos 1.1 + cos 0.75) ~ 0.244, which is
// exactly what the position tracks take back off. The angles are shared
// with the common package (`crouch-pose.ts`), and the drop is derived from
// the rig the clip is built for, so a rig style with shorter legs squats
// proportionally lower — the clip is a factory of the rig's shape.
const THIGH: number = CROUCH_THIGH_ROTATION_RADIANS;
const KNEE: number = CROUCH_KNEE_BEND_RADIANS;

export function createCrouchingClip(
  shape: IPlayerModelShape,
): AnimationClipConfig<"crouching"> {
  const HIP_DROP: number = -getCrouchHipDrop(shape, THIGH, KNEE);
  return {
  id: "crouching",
  label: "Crouching",
  duration: 3.0,
  loop: true,
  keyframes: [
    {
      // Settled in the squat, exhaled
      time: 0,
      transforms: {
        torso: { position: [0, HIP_DROP, 0], rotation: [0.32, 0, 0] },
        head: { rotation: [-0.28, 0, 0] },
        armLeft: { rotation: [-0.35, 0, 0.06] },
        armRight: { rotation: [-0.35, 0, -0.06] },
        lowerArmLeft: { rotation: [-0.55, 0, 0] },
        lowerArmRight: { rotation: [-0.55, 0, 0] },
        legLeft: { position: [0, HIP_DROP, 0], rotation: [THIGH, 0, -0.1] },
        legRight: { position: [0, HIP_DROP, 0], rotation: [THIGH, 0, 0.1] },
        lowerLegLeft: { rotation: [KNEE, 0, 0] },
        lowerLegRight: { rotation: [KNEE, 0, 0] },
        footLeft: { rotation: [-0.75, 0, 0] },
        footRight: { rotation: [-0.75, 0, 0] },
      },
    },
    {
      // Inhaled: the chest rises a touch without unfolding the legs
      time: 1.5,
      transforms: {
        torso: {
          position: [0, HIP_DROP + 0.02, 0],
          rotation: [0.29, 0, 0],
        },
        head: { rotation: [-0.25, 0.02, 0] },
        armLeft: { rotation: [-0.32, 0, 0.08] },
        armRight: { rotation: [-0.32, 0, -0.08] },
        lowerArmLeft: { rotation: [-0.58, 0, 0] },
        lowerArmRight: { rotation: [-0.58, 0, 0] },
        legLeft: { position: [0, HIP_DROP, 0], rotation: [THIGH + 0.01, 0, -0.1] },
        legRight: { position: [0, HIP_DROP, 0], rotation: [THIGH + 0.01, 0, 0.1] },
        lowerLegLeft: { rotation: [KNEE - 0.01, 0, 0] },
        lowerLegRight: { rotation: [KNEE - 0.01, 0, 0] },
        footLeft: { rotation: [-0.75, 0, 0] },
        footRight: { rotation: [-0.75, 0, 0] },
      },
    },
    {
      // Back to exhaled for a seamless loop
      time: 3.0,
      transforms: {
        torso: { position: [0, HIP_DROP, 0], rotation: [0.32, 0, 0] },
        head: { rotation: [-0.28, 0, 0] },
        armLeft: { rotation: [-0.35, 0, 0.06] },
        armRight: { rotation: [-0.35, 0, -0.06] },
        lowerArmLeft: { rotation: [-0.55, 0, 0] },
        lowerArmRight: { rotation: [-0.55, 0, 0] },
        legLeft: { position: [0, HIP_DROP, 0], rotation: [THIGH, 0, -0.1] },
        legRight: { position: [0, HIP_DROP, 0], rotation: [THIGH, 0, 0.1] },
        lowerLegLeft: { rotation: [KNEE, 0, 0] },
        lowerLegRight: { rotation: [KNEE, 0, 0] },
        footLeft: { rotation: [-0.75, 0, 0] },
        footRight: { rotation: [-0.75, 0, 0] },
      },
    },
  ],
  };
}

/** The clip for the classic rig (tests and tools). */
const crouching: AnimationClipConfig<"crouching"> = createCrouchingClip(
  new PlayerModelShape(),
);

export default crouching;
